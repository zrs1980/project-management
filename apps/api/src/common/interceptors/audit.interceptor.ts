import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  // AuditService injected dynamically to avoid circular dependency issues
  private auditService: { log: (dto: unknown) => void } | null = null;

  setAuditService(service: { log: (dto: unknown) => void }) {
    this.auditService = service;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();

    if (!MUTATING_METHODS.has(request.method)) {
      return next.handle();
    }

    return next.handle().pipe(
      tap(() => {
        if (!this.auditService) return;

        const user = (request as Request & { user?: { id?: string; orgId?: string } }).user;
        const params = request.params as Record<string, string>;

        this.auditService.log({
          userId: user?.id,
          organizationId: params.orgId || user?.orgId,
          projectId: params.projectId,
          action: `${request.method} ${request.path}`,
          resourceType: this.extractResourceType(request.path),
          resourceId: params.taskId || params.projectId || params.orgId || 'unknown',
          metadata: {
            method: request.method,
            path: request.path,
            params,
          },
        });
      }),
    );
  }

  private extractResourceType(path: string): string {
    const segments = path.split('/').filter(Boolean);
    // Find last non-UUID, non-parameter segment
    const resourceSegments = segments.filter(
      (s) => !s.match(/^[0-9a-f-]{36}$/) && s !== 'api' && s !== 'v1',
    );
    return resourceSegments[resourceSegments.length - 1] || 'unknown';
  }
}

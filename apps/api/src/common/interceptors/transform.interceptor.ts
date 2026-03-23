import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ResponseEnvelope<T> {
  data: T;
  meta?: Record<string, unknown>;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ResponseEnvelope<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ResponseEnvelope<T>> {
    return next.handle().pipe(
      map((value) => {
        // If the response is already wrapped (has data key), pass through
        if (value && typeof value === 'object' && 'data' in (value as object)) {
          return value as unknown as ResponseEnvelope<T>;
        }

        return { data: value };
      }),
    );
  }
}

import { InjectQueue } from '@nestjs/bull';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bull';
import { CreateAuditLogDto } from './dto/create-audit-log.dto';

export const AUDIT_QUEUE = 'audit-log';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@InjectQueue(AUDIT_QUEUE) private auditQueue: Queue) {}

  /**
   * Fire-and-forget: adds audit event to the queue.
   * Never throws — audit failures must not break business logic.
   */
  log(dto: CreateAuditLogDto): void {
    this.auditQueue
      .add('write', dto, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
        removeOnFail: false,
      })
      .catch((err) => {
        this.logger.error('Failed to enqueue audit log', err);
      });
  }
}

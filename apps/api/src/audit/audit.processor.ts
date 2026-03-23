import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateAuditLogDto } from './dto/create-audit-log.dto';
import { AUDIT_QUEUE } from './audit.service';

@Processor(AUDIT_QUEUE)
export class AuditProcessor {
  private readonly logger = new Logger(AuditProcessor.name);

  constructor(private prisma: PrismaService) {}

  @Process('write')
  async handleWrite(job: Job<CreateAuditLogDto>): Promise<void> {
    const dto = job.data;

    try {
      await this.prisma.auditLog.create({
        data: {
          organizationId: dto.organizationId || null,
          projectId: dto.projectId || null,
          userId: dto.userId || null,
          action: dto.action,
          resourceType: dto.resourceType,
          resourceId: dto.resourceId,
          metadata: dto.metadata ? (dto.metadata as object) : undefined,
        },
      });
    } catch (err) {
      this.logger.error(`Failed to write audit log: ${err}`);
      throw err; // Re-throw so Bull retries
    }
  }
}

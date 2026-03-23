import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { AuditService, AUDIT_QUEUE } from './audit.service';
import { AuditProcessor } from './audit.processor';
import { PrismaModule } from '../common/prisma/prisma.module';

@Module({
  imports: [
    BullModule.registerQueue({ name: AUDIT_QUEUE }),
    PrismaModule,
  ],
  providers: [AuditService, AuditProcessor],
  exports: [AuditService],
})
export class AuditModule {}

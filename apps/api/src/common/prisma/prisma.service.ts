import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }

  /**
   * Deletes all data in the database in dependency order.
   * Only for use in test environments.
   */
  async cleanDb() {
    if (process.env.NODE_ENV !== 'test') {
      throw new Error('cleanDb() may only be called in test environment');
    }
    return this.$transaction([
      this.auditLog.deleteMany(),
      this.notification.deleteMany(),
      this.refreshToken.deleteMany(),
      this.invitationToken.deleteMany(),
      this.attachment.deleteMany(),
      this.comment.deleteMany(),
      this.taskAssignee.deleteMany(),
      this.task.deleteMany(),
      this.milestone.deleteMany(),
      this.phase.deleteMany(),
      this.document.deleteMany(),
      this.projectTeam.deleteMany(),
      this.projectMember.deleteMany(),
      this.project.deleteMany(),
      this.teamMember.deleteMany(),
      this.team.deleteMany(),
      this.organizationMember.deleteMany(),
      this.organization.deleteMany(),
      this.user.deleteMany(),
    ]);
  }
}

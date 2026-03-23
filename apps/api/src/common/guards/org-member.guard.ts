import { CanActivate, ExecutionContext, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrgMemberGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const orgId = request.params.orgId;

    if (!orgId) {
      return true;
    }

    if (!user) {
      throw new ForbiddenException('Not authenticated');
    }

    // Super admins and internal admins bypass org membership check
    if (user.role === 'SUPER_ADMIN' || user.role === 'INTERNAL_ADMIN') {
      // Still verify the org exists
      const org = await this.prisma.organization.findFirst({
        where: { id: orgId, deletedAt: null },
      });
      if (!org) {
        throw new NotFoundException('Organization not found');
      }
      return true;
    }

    const membership = await this.prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId: orgId,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this organization');
    }

    return true;
  }
}

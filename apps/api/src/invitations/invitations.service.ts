import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';

const INVITATION_TTL_HOURS = 72;

@Injectable()
export class InvitationsService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private configService: ConfigService,
  ) {}

  async findAll(orgId: string) {
    const invitations = await this.prisma.invitationToken.findMany({
      where: { organizationId: orgId },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Add computed status
    return invitations.map((inv) => ({
      ...inv,
      status: this.getStatus(inv),
    }));
  }

  async create(orgId: string, dto: CreateInvitationDto, inviterId: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id: orgId, deletedAt: null },
    });
    if (!org) throw new NotFoundException('Organization not found');

    const inviter = await this.prisma.user.findUnique({
      where: { id: inviterId },
      select: { id: true, name: true },
    });
    if (!inviter) throw new NotFoundException('Inviter not found');

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + INVITATION_TTL_HOURS);

    const invitation = await this.prisma.invitationToken.create({
      data: {
        email: dto.email,
        organizationId: orgId,
        projectId: dto.projectId || null,
        role: dto.role,
        createdById: inviterId,
        expiresAt,
      },
    });

    const appUrl = this.configService.get<string>('APP_URL', 'http://localhost:5173');
    const inviteUrl = `${appUrl}/accept-invitation?token=${invitation.id}`;

    await this.emailService.sendInvitation(dto.email, inviter.name, org.name, inviteUrl);

    return {
      ...invitation,
      status: this.getStatus(invitation),
    };
  }

  async revoke(orgId: string, invitationId: string) {
    const invitation = await this.prisma.invitationToken.findFirst({
      where: { id: invitationId, organizationId: orgId },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');

    return this.prisma.invitationToken.update({
      where: { id: invitationId },
      data: { revokedAt: new Date() },
    });
  }

  private getStatus(inv: {
    usedAt: Date | null;
    revokedAt: Date | null;
    expiresAt: Date;
  }): string {
    if (inv.usedAt) return 'USED';
    if (inv.revokedAt) return 'REVOKED';
    if (inv.expiresAt < new Date()) return 'EXPIRED';
    return 'PENDING';
  }
}

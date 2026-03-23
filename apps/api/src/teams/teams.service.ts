import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { AddTeamMemberDto } from './dto/add-team-member.dto';

@Injectable()
export class TeamsService {
  constructor(private prisma: PrismaService) {}

  async findAll(orgId: string) {
    return this.prisma.team.findMany({
      where: { organizationId: orgId },
      include: {
        _count: { select: { members: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(orgId: string, dto: CreateTeamDto) {
    return this.prisma.team.create({
      data: {
        name: dto.name,
        organizationId: orgId,
      },
    });
  }

  async findOne(orgId: string, teamId: string) {
    const team = await this.prisma.team.findFirst({
      where: { id: teamId, organizationId: orgId },
      include: {
        members: {
          include: {
            user: { select: { id: true, email: true, name: true, avatarUrl: true } },
          },
        },
      },
    });
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  async update(orgId: string, teamId: string, dto: UpdateTeamDto) {
    const team = await this.prisma.team.findFirst({
      where: { id: teamId, organizationId: orgId },
    });
    if (!team) throw new NotFoundException('Team not found');

    return this.prisma.team.update({
      where: { id: teamId },
      data: dto,
    });
  }

  async remove(orgId: string, teamId: string) {
    const team = await this.prisma.team.findFirst({
      where: { id: teamId, organizationId: orgId },
    });
    if (!team) throw new NotFoundException('Team not found');

    await this.prisma.team.delete({ where: { id: teamId } });
  }

  async addMember(orgId: string, teamId: string, dto: AddTeamMemberDto) {
    const team = await this.prisma.team.findFirst({
      where: { id: teamId, organizationId: orgId },
    });
    if (!team) throw new NotFoundException('Team not found');

    const user = await this.prisma.user.findFirst({
      where: { id: dto.userId, deletedAt: null },
    });
    if (!user) throw new NotFoundException('User not found');

    const existing = await this.prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId, userId: dto.userId } },
    });
    if (existing) throw new ConflictException('User is already a member of this team');

    return this.prisma.teamMember.create({
      data: { teamId, userId: dto.userId },
      include: {
        user: { select: { id: true, email: true, name: true, avatarUrl: true } },
      },
    });
  }

  async removeMember(orgId: string, teamId: string, userId: string) {
    const team = await this.prisma.team.findFirst({
      where: { id: teamId, organizationId: orgId },
    });
    if (!team) throw new NotFoundException('Team not found');

    const member = await this.prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId, userId } },
    });
    if (!member) throw new NotFoundException('Team member not found');

    await this.prisma.teamMember.delete({
      where: { teamId_userId: { teamId, userId } },
    });
  }
}

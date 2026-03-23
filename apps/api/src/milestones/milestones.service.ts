import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';

@Injectable()
export class MilestonesService {
  constructor(private prisma: PrismaService) {}

  private async assertPhase(orgId: string, projectId: string, phaseId: string) {
    const phase = await this.prisma.phase.findFirst({
      where: {
        id: phaseId,
        projectId,
        project: { organizationId: orgId, deletedAt: null },
      },
    });
    if (!phase) throw new NotFoundException('Phase not found');
    return phase;
  }

  async findAll(orgId: string, projectId: string, phaseId: string) {
    await this.assertPhase(orgId, projectId, phaseId);
    return this.prisma.milestone.findMany({
      where: { phaseId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(orgId: string, projectId: string, phaseId: string, dto: CreateMilestoneDto) {
    await this.assertPhase(orgId, projectId, phaseId);
    return this.prisma.milestone.create({
      data: {
        phaseId,
        name: dto.name,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        requiresSignOff: dto.requiresSignOff ?? false,
        isCritical: dto.isCritical ?? false,
      },
    });
  }

  async update(orgId: string, projectId: string, phaseId: string, milestoneId: string, dto: UpdateMilestoneDto) {
    await this.assertPhase(orgId, projectId, phaseId);
    const milestone = await this.prisma.milestone.findFirst({
      where: { id: milestoneId, phaseId },
    });
    if (!milestone) throw new NotFoundException('Milestone not found');

    return this.prisma.milestone.update({
      where: { id: milestoneId },
      data: {
        name: dto.name,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        requiresSignOff: dto.requiresSignOff,
        isCritical: dto.isCritical,
      },
    });
  }

  async complete(orgId: string, projectId: string, phaseId: string, milestoneId: string) {
    await this.assertPhase(orgId, projectId, phaseId);
    const milestone = await this.prisma.milestone.findFirst({
      where: { id: milestoneId, phaseId },
    });
    if (!milestone) throw new NotFoundException('Milestone not found');
    if (milestone.completedAt) {
      throw new BadRequestException('Milestone is already completed');
    }

    return this.prisma.milestone.update({
      where: { id: milestoneId },
      data: { completedAt: new Date() },
    });
  }

  async signOff(
    orgId: string,
    projectId: string,
    phaseId: string,
    milestoneId: string,
    userId: string,
    userRole: Role,
  ) {
    if (userRole !== Role.CUSTOMER_ADMIN) {
      throw new ForbiddenException('Only Customer Admins can sign off on milestones');
    }

    await this.assertPhase(orgId, projectId, phaseId);
    const milestone = await this.prisma.milestone.findFirst({
      where: { id: milestoneId, phaseId },
    });
    if (!milestone) throw new NotFoundException('Milestone not found');

    if (!milestone.requiresSignOff) {
      throw new BadRequestException('This milestone does not require sign-off');
    }

    if (!milestone.completedAt) {
      throw new BadRequestException('Milestone must be completed before sign-off');
    }

    if (milestone.signedOffAt) {
      throw new BadRequestException('Milestone has already been signed off');
    }

    return this.prisma.milestone.update({
      where: { id: milestoneId },
      data: {
        signedOffBy: userId,
        signedOffAt: new Date(),
      },
    });
  }
}

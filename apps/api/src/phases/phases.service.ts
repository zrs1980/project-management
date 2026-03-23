import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreatePhaseDto } from './dto/create-phase.dto';
import { UpdatePhaseDto } from './dto/update-phase.dto';
import { ReorderPhasesDto } from './dto/reorder-phases.dto';

@Injectable()
export class PhasesService {
  constructor(private prisma: PrismaService) {}

  private async assertProject(orgId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: orgId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async findAll(orgId: string, projectId: string) {
    await this.assertProject(orgId, projectId);
    return this.prisma.phase.findMany({
      where: { projectId },
      orderBy: { order: 'asc' },
      include: {
        milestones: { orderBy: { createdAt: 'asc' } },
        _count: { select: { tasks: true } },
      },
    });
  }

  async create(orgId: string, projectId: string, dto: CreatePhaseDto) {
    await this.assertProject(orgId, projectId);

    const maxOrder = await this.prisma.phase.aggregate({
      where: { projectId },
      _max: { order: true },
    });

    return this.prisma.phase.create({
      data: {
        projectId,
        name: dto.name,
        order: dto.order ?? (maxOrder._max.order ?? 0) + 1,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
    });
  }

  async update(orgId: string, projectId: string, phaseId: string, dto: UpdatePhaseDto) {
    await this.assertProject(orgId, projectId);
    const phase = await this.prisma.phase.findFirst({
      where: { id: phaseId, projectId },
    });
    if (!phase) throw new NotFoundException('Phase not found');

    return this.prisma.phase.update({
      where: { id: phaseId },
      data: {
        name: dto.name,
        order: dto.order,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
    });
  }

  async remove(orgId: string, projectId: string, phaseId: string) {
    await this.assertProject(orgId, projectId);
    const phase = await this.prisma.phase.findFirst({
      where: { id: phaseId, projectId },
    });
    if (!phase) throw new NotFoundException('Phase not found');

    await this.prisma.phase.delete({ where: { id: phaseId } });
  }

  async reorder(orgId: string, projectId: string, dto: ReorderPhasesDto) {
    await this.assertProject(orgId, projectId);

    await this.prisma.$transaction(
      dto.phases.map((item) =>
        this.prisma.phase.update({
          where: { id: item.id },
          data: { order: item.order },
        }),
      ),
    );

    return this.findAll(orgId, projectId);
  }
}

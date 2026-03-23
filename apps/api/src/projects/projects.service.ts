import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role, TaskPriority, TaskStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { AddProjectMemberDto } from './dto/add-project-member.dto';
import { AssignTeamDto } from './dto/assign-team.dto';

const CUSTOMER_ROLES = new Set([Role.CUSTOMER_ADMIN, Role.CUSTOMER_MEMBER, Role.GUEST]);

const NETSUITE_TEMPLATE = [
  {
    name: 'Discovery',
    order: 1,
    tasks: [
      { title: 'Kickoff meeting with stakeholders', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Document current business processes', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Internal gap analysis review', priority: TaskPriority.MEDIUM, isInternal: true },
    ],
    milestone: { name: 'Discovery Sign-Off', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'Solution Design',
    order: 2,
    tasks: [
      { title: 'Define chart of accounts structure', priority: TaskPriority.CRITICAL, isInternal: false },
      { title: 'Design workflow automations', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Internal solution architecture review', priority: TaskPriority.HIGH, isInternal: true },
    ],
    milestone: { name: 'Solution Design Approved', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'Configuration & Build',
    order: 3,
    tasks: [
      { title: 'Configure subsidiary and legal entities', priority: TaskPriority.HIGH, isInternal: true },
      { title: 'Build custom forms and workflows', priority: TaskPriority.HIGH, isInternal: true },
      { title: 'Review configuration with client team', priority: TaskPriority.MEDIUM, isInternal: false },
    ],
    milestone: { name: 'Build Complete', requiresSignOff: false, isCritical: false },
  },
  {
    name: 'Data Migration',
    order: 4,
    tasks: [
      { title: 'Provide data extract templates to client', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Client completes legacy data extraction', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Data cleansing and transformation', priority: TaskPriority.CRITICAL, isInternal: true },
    ],
    milestone: { name: 'Data Migration Validated', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'UAT',
    order: 5,
    tasks: [
      { title: 'Prepare UAT test scripts', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Execute UAT cycles', priority: TaskPriority.CRITICAL, isInternal: false },
      { title: 'Resolve UAT defects', priority: TaskPriority.HIGH, isInternal: true },
    ],
    milestone: { name: 'UAT Sign-Off', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'Go-Live',
    order: 6,
    tasks: [
      { title: 'Final data cutover preparation', priority: TaskPriority.CRITICAL, isInternal: true },
      { title: 'Go-live checklist review', priority: TaskPriority.CRITICAL, isInternal: false },
      { title: 'Production environment cutover', priority: TaskPriority.CRITICAL, isInternal: true },
    ],
    milestone: { name: 'Go-Live Complete', requiresSignOff: true, isCritical: true },
  },
  {
    name: 'Hypercare',
    order: 7,
    tasks: [
      { title: 'Daily hypercare stand-up calls', priority: TaskPriority.HIGH, isInternal: false },
      { title: 'Monitor system performance and errors', priority: TaskPriority.HIGH, isInternal: true },
      { title: 'Hypercare issue resolution', priority: TaskPriority.MEDIUM, isInternal: false },
    ],
    milestone: { name: 'Hypercare Period Complete', requiresSignOff: true, isCritical: false },
  },
];

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async findAll(orgId: string, user: { id: string; role: Role }) {
    const isCustomer = CUSTOMER_ROLES.has(user.role);

    if (isCustomer) {
      // Customers only see projects they're a member of
      return this.prisma.project.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          members: { some: { userId: user.id } },
        },
        include: {
          _count: { select: { phases: true, members: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    return this.prisma.project.findMany({
      where: { organizationId: orgId, deletedAt: null },
      include: { _count: { select: { phases: true, members: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(orgId: string, dto: CreateProjectDto, userId: string) {
    const project = await this.prisma.project.create({
      data: {
        organizationId: orgId,
        name: dto.name,
        description: dto.description,
        status: dto.status,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        targetGoLiveDate: dto.targetGoLiveDate ? new Date(dto.targetGoLiveDate) : undefined,
      },
    });

    // Auto-add creator as project manager
    await this.prisma.projectMember.create({
      data: { projectId: project.id, userId, role: Role.PROJECT_MANAGER },
    });

    if (dto.fromTemplate) {
      await this.createFromTemplate(project.id, orgId);
    }

    return project;
  }

  private async createFromTemplate(projectId: string, orgId: string) {
    for (const phaseData of NETSUITE_TEMPLATE) {
      const phase = await this.prisma.phase.create({
        data: { projectId, name: phaseData.name, order: phaseData.order },
      });

      await this.prisma.task.createMany({
        data: phaseData.tasks.map((t) => ({
          phaseId: phase.id,
          organizationId: orgId,
          title: t.title,
          status: TaskStatus.NOT_STARTED,
          priority: t.priority,
          isInternal: t.isInternal,
        })),
      });

      await this.prisma.milestone.create({
        data: {
          phaseId: phase.id,
          name: phaseData.milestone.name,
          requiresSignOff: phaseData.milestone.requiresSignOff,
          isCritical: phaseData.milestone.isCritical,
        },
      });
    }
  }

  async findOne(orgId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: orgId, deletedAt: null },
      include: {
        phases: {
          orderBy: { order: 'asc' },
          include: {
            milestones: { orderBy: { createdAt: 'asc' } },
            _count: { select: { tasks: true } },
          },
        },
        members: {
          include: {
            user: { select: { id: true, email: true, name: true, avatarUrl: true } },
          },
        },
        teams: { include: { team: true } },
      },
    });

    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async update(orgId: string, projectId: string, dto: UpdateProjectDto) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: orgId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    const { fromTemplate: _fromTemplate, startDate, targetGoLiveDate, ...rest } = dto;

    return this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...rest,
        ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
        ...(targetGoLiveDate !== undefined && {
          targetGoLiveDate: targetGoLiveDate ? new Date(targetGoLiveDate) : null,
        }),
      },
    });
  }

  async archive(orgId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: orgId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    return this.prisma.project.update({
      where: { id: projectId },
      data: { deletedAt: new Date() },
    });
  }

  async listMembers(orgId: string, projectId: string) {
    await this.assertProjectExists(orgId, projectId);
    return this.prisma.projectMember.findMany({
      where: { projectId },
      include: {
        user: { select: { id: true, email: true, name: true, avatarUrl: true, role: true } },
      },
    });
  }

  async addMember(orgId: string, projectId: string, dto: AddProjectMemberDto) {
    await this.assertProjectExists(orgId, projectId);

    const existing = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: dto.userId } },
    });
    if (existing) throw new ConflictException('User is already a project member');

    return this.prisma.projectMember.create({
      data: { projectId, userId: dto.userId, role: dto.role },
      include: {
        user: { select: { id: true, email: true, name: true, avatarUrl: true } },
      },
    });
  }

  async removeMember(orgId: string, projectId: string, userId: string) {
    await this.assertProjectExists(orgId, projectId);
    const member = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    if (!member) throw new NotFoundException('Project member not found');
    await this.prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });
  }

  async assignTeam(orgId: string, projectId: string, dto: AssignTeamDto) {
    await this.assertProjectExists(orgId, projectId);

    const team = await this.prisma.team.findFirst({
      where: { id: dto.teamId, organizationId: orgId },
    });
    if (!team) throw new NotFoundException('Team not found in this organization');

    const existing = await this.prisma.projectTeam.findUnique({
      where: { projectId_teamId: { projectId, teamId: dto.teamId } },
    });
    if (existing) throw new ConflictException('Team already assigned to this project');

    return this.prisma.projectTeam.create({
      data: { projectId, teamId: dto.teamId },
      include: { team: true },
    });
  }

  async unassignTeam(orgId: string, projectId: string, teamId: string) {
    await this.assertProjectExists(orgId, projectId);
    const pt = await this.prisma.projectTeam.findUnique({
      where: { projectId_teamId: { projectId, teamId } },
    });
    if (!pt) throw new NotFoundException('Team assignment not found');
    await this.prisma.projectTeam.delete({
      where: { projectId_teamId: { projectId, teamId } },
    });
  }

  async getDashboard(orgId: string, projectId: string) {
    await this.assertProjectExists(orgId, projectId);

    const [totalTasks, completedTasks, inProgressTasks, blockedTasks, milestones, members] =
      await this.prisma.$transaction([
        this.prisma.task.count({ where: { phase: { projectId }, organizationId: orgId, deletedAt: null } }),
        this.prisma.task.count({ where: { phase: { projectId }, organizationId: orgId, deletedAt: null, status: 'COMPLETED' } }),
        this.prisma.task.count({ where: { phase: { projectId }, organizationId: orgId, deletedAt: null, status: 'IN_PROGRESS' } }),
        this.prisma.task.count({ where: { phase: { projectId }, organizationId: orgId, deletedAt: null, status: 'BLOCKED' } }),
        this.prisma.milestone.findMany({
          where: { phase: { projectId } },
          orderBy: { createdAt: 'asc' },
        }),
        this.prisma.projectMember.count({ where: { projectId } }),
      ]);

    const completedMilestones = milestones.filter((m) => m.completedAt !== null).length;

    return {
      tasks: {
        total: totalTasks,
        completed: completedTasks,
        inProgress: inProgressTasks,
        blocked: blockedTasks,
        completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      milestones: {
        total: milestones.length,
        completed: completedMilestones,
        pending: milestones.length - completedMilestones,
        critical: milestones.filter((m) => m.isCritical).length,
      },
      memberCount: members,
    };
  }

  private async assertProjectExists(orgId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: orgId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }
}

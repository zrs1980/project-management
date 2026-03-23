import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AuditService } from '../audit/audit.service';
import { EmailService } from '../email/email.service';
import { ConfigService } from '@nestjs/config';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { AssignTaskDto } from './dto/assign-task.dto';

const CUSTOMER_ROLES = new Set([Role.CUSTOMER_ADMIN, Role.CUSTOMER_MEMBER, Role.GUEST]);

@Injectable()
export class TasksService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
    private realtimeGateway: RealtimeGateway,
    private auditService: AuditService,
    private emailService: EmailService,
    private configService: ConfigService,
  ) {}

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

  async findAll(orgId: string, projectId: string, phaseId: string, userRole: Role) {
    await this.assertPhase(orgId, projectId, phaseId);

    const isCustomer = CUSTOMER_ROLES.has(userRole);

    return this.prisma.task.findMany({
      where: {
        phaseId,
        organizationId: orgId,
        deletedAt: null,
        ...(isCustomer && { isInternal: false }),
      },
      include: {
        assignees: {
          include: {
            user: { select: { id: true, email: true, name: true, avatarUrl: true } },
          },
        },
        _count: { select: { comments: true, attachments: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(orgId: string, projectId: string, phaseId: string, dto: CreateTaskDto, userId: string) {
    await this.assertPhase(orgId, projectId, phaseId);

    const task = await this.prisma.task.create({
      data: {
        phaseId,
        organizationId: orgId,
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        isInternal: dto.isInternal ?? false,
      },
    });

    this.auditService.log({
      organizationId: orgId,
      projectId,
      userId,
      action: 'task.created',
      resourceType: 'task',
      resourceId: task.id,
      metadata: { title: task.title },
    });

    return task;
  }

  async findOne(orgId: string, projectId: string, phaseId: string, taskId: string, userRole: Role) {
    await this.assertPhase(orgId, projectId, phaseId);
    const isCustomer = CUSTOMER_ROLES.has(userRole);

    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        phaseId,
        organizationId: orgId,
        deletedAt: null,
        ...(isCustomer && { isInternal: false }),
      },
      include: {
        assignees: {
          include: {
            user: { select: { id: true, email: true, name: true, avatarUrl: true } },
          },
        },
        comments: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'asc' },
          include: {
            user: { select: { id: true, email: true, name: true, avatarUrl: true } },
          },
        },
        attachments: {
          where: { deletedAt: null },
          include: {
            uploader: { select: { id: true, email: true, name: true } },
          },
        },
      },
    });

    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async update(
    orgId: string,
    projectId: string,
    phaseId: string,
    taskId: string,
    dto: UpdateTaskDto,
    userId: string,
  ) {
    await this.assertPhase(orgId, projectId, phaseId);

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, phaseId, organizationId: orgId, deletedAt: null },
    });
    if (!task) throw new NotFoundException('Task not found');

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        isInternal: dto.isInternal,
      },
    });

    // Emit realtime event if status changed
    if (dto.status && dto.status !== task.status) {
      this.realtimeGateway.emitTaskUpdated(orgId, updated);
    }

    this.auditService.log({
      organizationId: orgId,
      projectId,
      userId,
      action: 'task.updated',
      resourceType: 'task',
      resourceId: taskId,
      metadata: { changes: dto },
    });

    return updated;
  }

  async softDelete(
    orgId: string,
    projectId: string,
    phaseId: string,
    taskId: string,
    userId: string,
  ) {
    await this.assertPhase(orgId, projectId, phaseId);

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, phaseId, organizationId: orgId, deletedAt: null },
    });
    if (!task) throw new NotFoundException('Task not found');

    const deleted = await this.prisma.task.update({
      where: { id: taskId },
      data: { deletedAt: new Date() },
    });

    this.auditService.log({
      organizationId: orgId,
      projectId,
      userId,
      action: 'task.deleted',
      resourceType: 'task',
      resourceId: taskId,
    });

    return deleted;
  }

  async assign(
    orgId: string,
    projectId: string,
    phaseId: string,
    taskId: string,
    dto: AssignTaskDto,
    actorId: string,
  ) {
    await this.assertPhase(orgId, projectId, phaseId);

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, phaseId, organizationId: orgId, deletedAt: null },
      include: { phase: { include: { project: true } } },
    });
    if (!task) throw new NotFoundException('Task not found');

    const existing = await this.prisma.taskAssignee.findUnique({
      where: { taskId_userId: { taskId, userId: dto.userId } },
    });
    if (existing) throw new ConflictException('User is already assigned to this task');

    const assignee = await this.prisma.taskAssignee.create({
      data: { taskId, userId: dto.userId },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    // Create notification
    const notification = await this.notificationsService.create({
      userId: dto.userId,
      type: 'TASK_ASSIGNED',
      title: 'New task assigned',
      body: `You have been assigned to task: ${task.title}`,
      resourceType: 'task',
      resourceId: taskId,
    });

    // Emit realtime notification
    this.realtimeGateway.emitNotification(dto.userId, notification);

    // Send email
    const appUrl = this.configService.get<string>('APP_URL', 'http://localhost:5173');
    const taskUrl = `${appUrl}/orgs/${orgId}/projects/${projectId}/tasks/${taskId}`;
    await this.emailService.sendTaskAssigned(
      assignee.user.email,
      task.title,
      task.phase.project.name,
      taskUrl,
    );

    this.auditService.log({
      organizationId: orgId,
      projectId,
      userId: actorId,
      action: 'task.assigned',
      resourceType: 'task',
      resourceId: taskId,
      metadata: { assignedUserId: dto.userId },
    });

    return assignee;
  }

  async unassign(
    orgId: string,
    projectId: string,
    phaseId: string,
    taskId: string,
    userId: string,
    actorId: string,
  ) {
    await this.assertPhase(orgId, projectId, phaseId);

    const task = await this.prisma.task.findFirst({
      where: { id: taskId, phaseId, organizationId: orgId, deletedAt: null },
    });
    if (!task) throw new NotFoundException('Task not found');

    const assignee = await this.prisma.taskAssignee.findUnique({
      where: { taskId_userId: { taskId, userId } },
    });
    if (!assignee) throw new NotFoundException('Assignment not found');

    await this.prisma.taskAssignee.delete({
      where: { taskId_userId: { taskId, userId } },
    });

    this.auditService.log({
      organizationId: orgId,
      projectId,
      userId: actorId,
      action: 'task.unassigned',
      resourceType: 'task',
      resourceId: taskId,
      metadata: { unassignedUserId: userId },
    });
  }
}

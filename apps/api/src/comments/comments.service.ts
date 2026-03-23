import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
    private realtimeGateway: RealtimeGateway,
  ) {}

  private async assertTask(orgId: string, taskId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, organizationId: orgId, deletedAt: null },
      include: {
        assignees: { include: { user: { select: { id: true } } } },
        phase: { include: { project: { select: { name: true } } } },
      },
    });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async findAll(orgId: string, taskId: string) {
    await this.assertTask(orgId, taskId);
    return this.prisma.comment.findMany({
      where: { taskId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      include: {
        user: { select: { id: true, email: true, name: true, avatarUrl: true } },
      },
    });
  }

  async create(orgId: string, taskId: string, dto: CreateCommentDto, userId: string) {
    const task = await this.assertTask(orgId, taskId);

    const comment = await this.prisma.comment.create({
      data: { taskId, userId, body: dto.body },
      include: {
        user: { select: { id: true, email: true, name: true, avatarUrl: true } },
      },
    });

    // Notify all task assignees (except the commenter)
    const assigneeIds = task.assignees
      .map((a) => a.user.id)
      .filter((id) => id !== userId);

    for (const assigneeId of assigneeIds) {
      const notification = await this.notificationsService.create({
        userId: assigneeId,
        type: 'TASK_COMMENTED',
        title: 'New comment on task',
        body: `New comment on: ${task.title}`,
        resourceType: 'task',
        resourceId: taskId,
      });
      this.realtimeGateway.emitNotification(assigneeId, notification);
    }

    return comment;
  }

  async update(orgId: string, taskId: string, commentId: string, dto: UpdateCommentDto, userId: string) {
    await this.assertTask(orgId, taskId);

    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, taskId, deletedAt: null },
    });
    if (!comment) throw new NotFoundException('Comment not found');

    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    return this.prisma.comment.update({
      where: { id: commentId },
      data: { body: dto.body },
      include: {
        user: { select: { id: true, email: true, name: true, avatarUrl: true } },
      },
    });
  }

  async softDelete(orgId: string, taskId: string, commentId: string, userId: string) {
    await this.assertTask(orgId, taskId);

    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, taskId, deletedAt: null },
    });
    if (!comment) throw new NotFoundException('Comment not found');

    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    return this.prisma.comment.update({
      where: { id: commentId },
      data: { deletedAt: new Date() },
    });
  }
}

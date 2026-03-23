import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { AssignTaskDto } from './dto/assign-task.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Tasks')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('orgs/:orgId/projects/:projectId/phases/:phaseId/tasks')
export class TasksController {
  constructor(private tasksService: TasksService) {}

  @Get()
  @ApiOperation({ summary: 'List tasks (internal tasks hidden from customer roles)' })
  findAll(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.tasksService.findAll(orgId, projectId, phaseId, user.role);
  }

  @Post()
  @ApiOperation({ summary: 'Create a task' })
  create(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Body() dto: CreateTaskDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.tasksService.create(orgId, projectId, phaseId, dto, user.id);
  }

  @Get(':taskId')
  @ApiOperation({ summary: 'Get task with comments and attachments' })
  findOne(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.tasksService.findOne(orgId, projectId, phaseId, taskId, user.role);
  }

  @Patch(':taskId')
  @ApiOperation({ summary: 'Update a task' })
  update(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.tasksService.update(orgId, projectId, phaseId, taskId, dto, user.id);
  }

  @Delete(':taskId')
  @ApiOperation({ summary: 'Soft delete a task' })
  softDelete(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Param('taskId') taskId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.tasksService.softDelete(orgId, projectId, phaseId, taskId, user.id);
  }

  @Post(':taskId/assign')
  @ApiOperation({ summary: 'Assign user to task' })
  assign(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Param('taskId') taskId: string,
    @Body() dto: AssignTaskDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.tasksService.assign(orgId, projectId, phaseId, taskId, dto, user.id);
  }

  @Delete(':taskId/assign/:userId')
  @ApiOperation({ summary: 'Unassign user from task' })
  unassign(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Param('taskId') taskId: string,
    @Param('userId') userId: string,
    @CurrentUser() actor: { id: string },
  ) {
    return this.tasksService.unassign(orgId, projectId, phaseId, taskId, userId, actor.id);
  }
}

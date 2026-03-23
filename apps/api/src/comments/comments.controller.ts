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
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Comments')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('orgs/:orgId/projects/:projectId/tasks/:taskId/comments')
export class CommentsController {
  constructor(private commentsService: CommentsService) {}

  @Get()
  @ApiOperation({ summary: 'List comments on a task' })
  findAll(
    @Param('orgId') orgId: string,
    @Param('taskId') taskId: string,
  ) {
    return this.commentsService.findAll(orgId, taskId);
  }

  @Post()
  @ApiOperation({ summary: 'Add a comment to a task' })
  create(
    @Param('orgId') orgId: string,
    @Param('taskId') taskId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.commentsService.create(orgId, taskId, dto, user.id);
  }

  @Patch(':commentId')
  @ApiOperation({ summary: 'Edit own comment' })
  update(
    @Param('orgId') orgId: string,
    @Param('taskId') taskId: string,
    @Param('commentId') commentId: string,
    @Body() dto: UpdateCommentDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.commentsService.update(orgId, taskId, commentId, dto, user.id);
  }

  @Delete(':commentId')
  @ApiOperation({ summary: 'Soft delete own comment' })
  softDelete(
    @Param('orgId') orgId: string,
    @Param('taskId') taskId: string,
    @Param('commentId') commentId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.commentsService.softDelete(orgId, taskId, commentId, user.id);
  }
}

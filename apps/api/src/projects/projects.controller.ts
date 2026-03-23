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
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { AddProjectMemberDto } from './dto/add-project-member.dto';
import { AssignTeamDto } from './dto/assign-team.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Projects')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard, OrgMemberGuard)
@Controller('orgs/:orgId/projects')
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  @Get()
  @ApiOperation({ summary: 'List projects (customers only see their own)' })
  findAll(
    @Param('orgId') orgId: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.projectsService.findAll(orgId, user);
  }

  @Post()
  @Roles(Role.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Create a project (PM+)' })
  create(
    @Param('orgId') orgId: string,
    @Body() dto: CreateProjectDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.projectsService.create(orgId, dto, user.id);
  }

  @Get(':projectId')
  @ApiOperation({ summary: 'Get project with phases and milestones' })
  findOne(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.projectsService.findOne(orgId, projectId);
  }

  @Patch(':projectId')
  @Roles(Role.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Update project' })
  update(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(orgId, projectId, dto);
  }

  @Delete(':projectId')
  @Roles(Role.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Archive (soft-delete) project' })
  archive(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.projectsService.archive(orgId, projectId);
  }

  @Get(':projectId/members')
  @ApiOperation({ summary: 'List project members' })
  listMembers(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.projectsService.listMembers(orgId, projectId);
  }

  @Post(':projectId/members')
  @Roles(Role.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Add member to project' })
  addMember(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Body() dto: AddProjectMemberDto,
  ) {
    return this.projectsService.addMember(orgId, projectId, dto);
  }

  @Delete(':projectId/members/:userId')
  @Roles(Role.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Remove member from project' })
  removeMember(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('userId') userId: string,
  ) {
    return this.projectsService.removeMember(orgId, projectId, userId);
  }

  @Post(':projectId/teams')
  @Roles(Role.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Assign team to project' })
  assignTeam(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Body() dto: AssignTeamDto,
  ) {
    return this.projectsService.assignTeam(orgId, projectId, dto);
  }

  @Delete(':projectId/teams/:teamId')
  @Roles(Role.PROJECT_MANAGER)
  @ApiOperation({ summary: 'Unassign team from project' })
  unassignTeam(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('teamId') teamId: string,
  ) {
    return this.projectsService.unassignTeam(orgId, projectId, teamId);
  }

  @Get(':projectId/dashboard')
  @ApiOperation({ summary: 'Get project dashboard summary stats' })
  getDashboard(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.projectsService.getDashboard(orgId, projectId);
  }
}

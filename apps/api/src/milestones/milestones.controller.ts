import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { MilestonesService } from './milestones.service';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Milestones')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('orgs/:orgId/projects/:projectId/phases/:phaseId/milestones')
export class MilestonesController {
  constructor(private milestonesService: MilestonesService) {}

  @Get()
  @ApiOperation({ summary: 'List milestones in a phase' })
  findAll(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
  ) {
    return this.milestonesService.findAll(orgId, projectId, phaseId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a milestone' })
  create(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Body() dto: CreateMilestoneDto,
  ) {
    return this.milestonesService.create(orgId, projectId, phaseId, dto);
  }

  @Patch(':milestoneId')
  @ApiOperation({ summary: 'Update a milestone' })
  update(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Param('milestoneId') milestoneId: string,
    @Body() dto: UpdateMilestoneDto,
  ) {
    return this.milestonesService.update(orgId, projectId, phaseId, milestoneId, dto);
  }

  @Post(':milestoneId/complete')
  @ApiOperation({ summary: 'Mark milestone as complete (PM+)' })
  complete(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Param('milestoneId') milestoneId: string,
  ) {
    return this.milestonesService.complete(orgId, projectId, phaseId, milestoneId);
  }

  @Post(':milestoneId/sign-off')
  @ApiOperation({ summary: 'Customer sign-off on milestone (CUSTOMER_ADMIN only)' })
  signOff(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Param('milestoneId') milestoneId: string,
    @CurrentUser() user: { id: string; role: Role },
  ) {
    return this.milestonesService.signOff(orgId, projectId, phaseId, milestoneId, user.id, user.role);
  }
}

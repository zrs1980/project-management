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
import { PhasesService } from './phases.service';
import { CreatePhaseDto } from './dto/create-phase.dto';
import { UpdatePhaseDto } from './dto/update-phase.dto';
import { ReorderPhasesDto } from './dto/reorder-phases.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';

@ApiTags('Phases')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('orgs/:orgId/projects/:projectId/phases')
export class PhasesController {
  constructor(private phasesService: PhasesService) {}

  @Get()
  @ApiOperation({ summary: 'List phases with milestones' })
  findAll(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.phasesService.findAll(orgId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a phase' })
  create(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreatePhaseDto,
  ) {
    return this.phasesService.create(orgId, projectId, dto);
  }

  @Patch('reorder')
  @ApiOperation({ summary: 'Reorder phases' })
  reorder(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Body() dto: ReorderPhasesDto,
  ) {
    return this.phasesService.reorder(orgId, projectId, dto);
  }

  @Patch(':phaseId')
  @ApiOperation({ summary: 'Update a phase' })
  update(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
    @Body() dto: UpdatePhaseDto,
  ) {
    return this.phasesService.update(orgId, projectId, phaseId, dto);
  }

  @Delete(':phaseId')
  @ApiOperation({ summary: 'Delete a phase' })
  remove(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('phaseId') phaseId: string,
  ) {
    return this.phasesService.remove(orgId, projectId, phaseId);
  }
}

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
import { TeamsService } from './teams.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { AddTeamMemberDto } from './dto/add-team-member.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';

@ApiTags('Teams')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('orgs/:orgId/teams')
export class TeamsController {
  constructor(private teamsService: TeamsService) {}

  @Get()
  @ApiOperation({ summary: 'List all teams in org' })
  findAll(@Param('orgId') orgId: string) {
    return this.teamsService.findAll(orgId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a team' })
  create(@Param('orgId') orgId: string, @Body() dto: CreateTeamDto) {
    return this.teamsService.create(orgId, dto);
  }

  @Get(':teamId')
  @ApiOperation({ summary: 'Get team with members' })
  findOne(@Param('orgId') orgId: string, @Param('teamId') teamId: string) {
    return this.teamsService.findOne(orgId, teamId);
  }

  @Patch(':teamId')
  @ApiOperation({ summary: 'Update team' })
  update(
    @Param('orgId') orgId: string,
    @Param('teamId') teamId: string,
    @Body() dto: UpdateTeamDto,
  ) {
    return this.teamsService.update(orgId, teamId, dto);
  }

  @Delete(':teamId')
  @ApiOperation({ summary: 'Delete team' })
  remove(@Param('orgId') orgId: string, @Param('teamId') teamId: string) {
    return this.teamsService.remove(orgId, teamId);
  }

  @Post(':teamId/members')
  @ApiOperation({ summary: 'Add member to team' })
  addMember(
    @Param('orgId') orgId: string,
    @Param('teamId') teamId: string,
    @Body() dto: AddTeamMemberDto,
  ) {
    return this.teamsService.addMember(orgId, teamId, dto);
  }

  @Delete(':teamId/members/:userId')
  @ApiOperation({ summary: 'Remove member from team' })
  removeMember(
    @Param('orgId') orgId: string,
    @Param('teamId') teamId: string,
    @Param('userId') userId: string,
  ) {
    return this.teamsService.removeMember(orgId, teamId, userId);
  }
}

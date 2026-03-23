import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { OrgsService } from './orgs.service';
import { CreateOrgDto } from './dto/create-org.dto';
import { UpdateOrgDto } from './dto/update-org.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Organizations')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class OrgsController {
  constructor(private orgsService: OrgsService) {}

  // ─── Internal routes ───────────────────────────────────────

  @Get('internal/orgs')
  @Roles(Role.INTERNAL_ADMIN)
  @ApiOperation({ summary: 'List all organizations (Internal Admin)' })
  findAll() {
    return this.orgsService.findAll();
  }

  @Post('internal/orgs')
  @Roles(Role.INTERNAL_ADMIN)
  @ApiOperation({ summary: 'Create a new organization (Internal Admin)' })
  create(@Body() dto: CreateOrgDto) {
    return this.orgsService.create(dto);
  }

  // ─── Tenant-scoped routes ───────────────────────────────────

  @Get('orgs/:orgId')
  @UseGuards(OrgMemberGuard)
  @ApiOperation({ summary: 'Get organization by ID' })
  findOne(@Param('orgId') orgId: string) {
    return this.orgsService.findOne(orgId);
  }

  @Patch('orgs/:orgId')
  @Roles(Role.INTERNAL_ADMIN)
  @ApiOperation({ summary: 'Update organization' })
  update(@Param('orgId') orgId: string, @Body() dto: UpdateOrgDto) {
    return this.orgsService.update(orgId, dto);
  }

  @Delete('orgs/:orgId')
  @Roles(Role.INTERNAL_ADMIN)
  @ApiOperation({ summary: 'Archive (soft-delete) organization' })
  archive(@Param('orgId') orgId: string) {
    return this.orgsService.archive(orgId);
  }

  @Get('orgs/:orgId/members')
  @UseGuards(OrgMemberGuard)
  @ApiOperation({ summary: 'List organization members' })
  listMembers(@Param('orgId') orgId: string) {
    return this.orgsService.listMembers(orgId);
  }

  @Post('orgs/:orgId/members')
  @Roles(Role.INTERNAL_ADMIN)
  @UseGuards(OrgMemberGuard)
  @ApiOperation({ summary: 'Add member to organization' })
  addMember(@Param('orgId') orgId: string, @Body() dto: AddMemberDto) {
    return this.orgsService.addMember(orgId, dto);
  }

  @Delete('orgs/:orgId/members/:userId')
  @Roles(Role.CUSTOMER_ADMIN)
  @UseGuards(OrgMemberGuard)
  @ApiOperation({ summary: 'Remove member from organization' })
  removeMember(
    @Param('orgId') orgId: string,
    @Param('userId') userId: string,
  ) {
    return this.orgsService.removeMember(orgId, userId);
  }

  @Get('orgs/:orgId/audit')
  @Roles(Role.INTERNAL_ADMIN)
  @UseGuards(OrgMemberGuard)
  @ApiOperation({ summary: 'Get audit log for organization' })
  getAuditLog(
    @Param('orgId') orgId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 50,
  ) {
    return this.orgsService.getAuditLog(orgId, +page, +limit);
  }
}

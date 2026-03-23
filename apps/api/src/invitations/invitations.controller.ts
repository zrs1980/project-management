import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Invitations')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('orgs/:orgId/invitations')
export class InvitationsController {
  constructor(private invitationsService: InvitationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all invitations for an organization' })
  findAll(@Param('orgId') orgId: string) {
    return this.invitationsService.findAll(orgId);
  }

  @Post()
  @ApiOperation({ summary: 'Send an invitation email' })
  create(
    @Param('orgId') orgId: string,
    @Body() dto: CreateInvitationDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.invitationsService.create(orgId, dto, user.id);
  }

  @Delete(':invitationId')
  @ApiOperation({ summary: 'Revoke an invitation' })
  revoke(
    @Param('orgId') orgId: string,
    @Param('invitationId') invitationId: string,
  ) {
    return this.invitationsService.revoke(orgId, invitationId);
  }
}

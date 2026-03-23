import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { FilesService } from './files.service';
import { UploadFileDto } from './dto/upload-file.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrgMemberGuard } from '../common/guards/org-member.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Files')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, OrgMemberGuard)
@Controller('orgs/:orgId/projects/:projectId/files')
export class FilesController {
  constructor(private filesService: FilesService) {}

  @Get()
  @ApiOperation({ summary: 'List documents with attachments' })
  listDocuments(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.filesService.listDocuments(orgId, projectId);
  }

  @Post('upload')
  @ApiOperation({ summary: 'Upload a file to Supabase Storage' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
    }),
  )
  upload(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadFileDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.filesService.upload(orgId, projectId, file, dto, user.id);
  }

  @Get(':attachmentId/download')
  @ApiOperation({ summary: 'Generate signed download URL (valid 1 hour)' })
  getDownloadUrl(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('attachmentId') attachmentId: string,
  ) {
    return this.filesService.getDownloadUrl(orgId, projectId, attachmentId);
  }

  @Delete(':attachmentId')
  @ApiOperation({ summary: 'Soft delete an attachment' })
  softDelete(
    @Param('orgId') orgId: string,
    @Param('projectId') projectId: string,
    @Param('attachmentId') attachmentId: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.filesService.softDelete(orgId, projectId, attachmentId, user.id);
  }
}

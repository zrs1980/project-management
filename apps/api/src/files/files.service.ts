import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../common/prisma/prisma.service';
import { UploadFileDto } from './dto/upload-file.dto';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
  'application/zip',
]);

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const STORAGE_BUCKET = 'project-files';

@Injectable()
export class FilesService {
  private supabase: SupabaseClient;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    const url = configService.get<string>('SUPABASE_URL', '');
    const serviceKey = configService.get<string>('SUPABASE_SERVICE_ROLE_KEY', '');
    this.supabase = createClient(url, serviceKey);
  }

  async listDocuments(orgId: string, projectId: string) {
    await this.assertProject(orgId, projectId);
    return this.prisma.document.findMany({
      where: { projectId, organizationId: orgId, deletedAt: null },
      include: {
        attachments: {
          where: { deletedAt: null },
          include: {
            uploader: { select: { id: true, email: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upload(
    orgId: string,
    projectId: string,
    file: Express.Multer.File,
    dto: UploadFileDto,
    userId: string,
  ) {
    await this.assertProject(orgId, projectId);

    // Validate mime type
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(`File type ${file.mimetype} is not allowed`);
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File exceeds maximum size of 100MB');
    }

    const fileId = uuidv4();
    const storagePath = `${orgId}/${projectId}/${fileId}-${file.originalname}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await this.supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      throw new BadRequestException(`Upload failed: ${uploadError.message}`);
    }

    // Resolve or create document
    let documentId = dto.documentId;
    if (!documentId && dto.documentName) {
      const doc = await this.prisma.document.create({
        data: {
          projectId,
          organizationId: orgId,
          name: dto.documentName,
          folder: dto.folder || '/',
        },
      });
      documentId = doc.id;
    }

    // Create attachment record
    const attachment = await this.prisma.attachment.create({
      data: {
        taskId: dto.taskId || null,
        documentId: documentId || null,
        uploadedById: userId,
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        storagePath,
      },
      include: {
        uploader: { select: { id: true, email: true, name: true } },
      },
    });

    return attachment;
  }

  async getDownloadUrl(orgId: string, projectId: string, attachmentId: string) {
    await this.assertProject(orgId, projectId);

    const attachment = await this.prisma.attachment.findFirst({
      where: { id: attachmentId, deletedAt: null },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');

    // Verify the attachment belongs to this org (via task or document)
    const isOrgAttachment = await this.verifyAttachmentOrg(attachment, orgId);
    if (!isOrgAttachment) throw new NotFoundException('Attachment not found');

    const { data, error } = await this.supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(attachment.storagePath, 3600); // 1 hour

    if (error || !data) {
      throw new BadRequestException('Failed to generate download URL');
    }

    return { url: data.signedUrl, expiresIn: 3600 };
  }

  async softDelete(orgId: string, projectId: string, attachmentId: string, userId: string) {
    await this.assertProject(orgId, projectId);

    const attachment = await this.prisma.attachment.findFirst({
      where: { id: attachmentId, deletedAt: null },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');

    const isOrgAttachment = await this.verifyAttachmentOrg(attachment, orgId);
    if (!isOrgAttachment) throw new NotFoundException('Attachment not found');

    return this.prisma.attachment.update({
      where: { id: attachmentId },
      data: { deletedAt: new Date() },
    });
  }

  private async assertProject(orgId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId: orgId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  private async verifyAttachmentOrg(
    attachment: { taskId?: string | null; documentId?: string | null },
    orgId: string,
  ): Promise<boolean> {
    if (attachment.taskId) {
      const task = await this.prisma.task.findFirst({
        where: { id: attachment.taskId, organizationId: orgId },
      });
      return task !== null;
    }
    if (attachment.documentId) {
      const doc = await this.prisma.document.findFirst({
        where: { id: attachment.documentId, organizationId: orgId },
      });
      return doc !== null;
    }
    return false;
  }
}

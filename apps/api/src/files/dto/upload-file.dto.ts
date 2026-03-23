import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class UploadFileDto {
  @ApiPropertyOptional({ description: 'Task ID to attach file to' })
  @IsUUID()
  @IsOptional()
  taskId?: string;

  @ApiPropertyOptional({ description: 'Document ID to attach file to' })
  @IsUUID()
  @IsOptional()
  documentId?: string;

  @ApiPropertyOptional({ description: 'Document name (required if creating new document)' })
  @IsString()
  @IsOptional()
  documentName?: string;

  @ApiPropertyOptional({ description: 'Folder path for document', default: '/' })
  @IsString()
  @IsOptional()
  folder?: string;
}

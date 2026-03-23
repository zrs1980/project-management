import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsUUID } from 'class-validator';

export class CreateInvitationDto {
  @ApiProperty({ example: 'newuser@acme.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ enum: Role })
  @IsEnum(Role)
  role: Role;

  @ApiPropertyOptional({ description: 'Optionally add to a specific project' })
  @IsUUID()
  @IsOptional()
  projectId?: string;
}

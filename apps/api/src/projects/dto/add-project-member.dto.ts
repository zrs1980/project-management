import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsEnum, IsUUID } from 'class-validator';

export class AddProjectMemberDto {
  @ApiProperty()
  @IsUUID()
  userId: string;

  @ApiProperty({ enum: Role })
  @IsEnum(Role)
  role: Role;
}

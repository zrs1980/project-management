import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({ example: 'I have reviewed the configuration and it looks good.' })
  @IsString()
  @MinLength(1)
  body: string;
}

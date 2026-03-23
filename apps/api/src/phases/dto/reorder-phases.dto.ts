import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class PhaseOrderItem {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiProperty()
  @IsInt()
  order: number;
}

export class ReorderPhasesDto {
  @ApiProperty({ type: [PhaseOrderItem] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PhaseOrderItem)
  phases: PhaseOrderItem[];
}

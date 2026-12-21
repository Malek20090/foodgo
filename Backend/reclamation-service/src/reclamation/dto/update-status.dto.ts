import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { ReclamationStatus } from '../entities/enums.js';

export class UpdateStatusDto {
  @ApiProperty({ enum: ReclamationStatus, example: ReclamationStatus.EN_COURS })
  @IsEnum(ReclamationStatus)
  status!: ReclamationStatus;
}
import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateReclamationDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  orderId!: number;

  @ApiProperty({ example: 'Plat manquant' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  type!: string;
}
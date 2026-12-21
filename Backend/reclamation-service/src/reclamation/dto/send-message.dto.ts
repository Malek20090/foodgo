import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({ example: 'Il manque ma boisson dans la commande.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  text!: string;
}
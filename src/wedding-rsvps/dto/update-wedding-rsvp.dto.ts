import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateWeddingRsvpDto } from './create-wedding-rsvp.dto';

export class UpdateWeddingRsvpDto extends PartialType(CreateWeddingRsvpDto) {
  @ApiPropertyOptional({
    example: true,
    description: 'Tampilkan atau sembunyikan ucapan di halaman undangan',
  })
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;
}

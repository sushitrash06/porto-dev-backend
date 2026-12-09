import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WeddingAttendance } from '@prisma/client';

/**
 * Maps Indonesian UI labels or enum variants (e.g. "Hadir", "Tidak Hadir", "Ragu-ragu")
 * into canonical WeddingAttendance enum values.
 */
export function normalizeWeddingAttendance(
  value: unknown,
): WeddingAttendance | unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, '_');

  if (normalized === 'HADIR') {
    return WeddingAttendance.HADIR;
  }
  if (normalized === 'TIDAK_HADIR' || normalized === 'ABSENT') {
    return WeddingAttendance.TIDAK_HADIR;
  }
  if (
    normalized === 'RAGU' ||
    normalized === 'RAGU_RAGU' ||
    normalized === 'MASIH_RAGU'
  ) {
    return WeddingAttendance.RAGU;
  }

  return value;
}

/**
 * Parses numeric values or strings like "1 Orang" into an integer guest count.
 */
export function parseGuestCount(value: unknown): number | unknown {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const match = trimmed.match(/^-?\d+/);
    if (match) {
      return parseInt(match[0], 10);
    }
  }
  return value;
}

export class CreateWeddingRsvpDto {
  @ApiProperty({
    example: 'Tasya Khaerani',
    description: 'Nama lengkap tamu undangan',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi' })
  @MaxLength(120)
  fullName: string;

  @ApiPropertyOptional({
    enum: WeddingAttendance,
    default: WeddingAttendance.HADIR,
    example: 'Hadir',
    description:
      'Status kehadiran: HADIR (atau "Hadir"), TIDAK_HADIR (atau "Tidak Hadir"), RAGU (atau "Ragu-ragu")',
  })
  @Transform(({ value }) => normalizeWeddingAttendance(value))
  @IsOptional()
  @IsEnum(WeddingAttendance, {
    message: 'Kehadiran harus berupa HADIR, TIDAK_HADIR, atau RAGU',
  })
  attendance?: WeddingAttendance;

  @ApiPropertyOptional({
    example: 1,
    default: 1,
    minimum: 0,
    maximum: 20,
    description: 'Jumlah tamu (menerima angka atau string seperti "1 Orang")',
  })
  @Transform(({ value }) => parseGuestCount(value))
  @IsOptional()
  @IsInt({ message: 'Jumlah tamu harus berupa bilangan bulat' })
  @Min(0)
  @Max(20)
  guestCount?: number;

  @ApiPropertyOptional({
    example:
      'Selamat menempuh hidup baru Azka & Yuditia! Semoga sakinah, mawaddah, warahmah...',
    description:
      'Ucapan & doa restu untuk kedua mempelai (wajib diisi jika tidak memilih GIF)',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;

  @ApiPropertyOptional({
    example: 'https://media.giphy.com/media/3oz8xAFtqoOUUrsh7W/giphy.gif',
    description: 'URL GIF dari internet (http/https), opsional',
  })
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  })
  @IsOptional()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Link GIF harus berupa URL http/https yang valid' },
  )
  @MaxLength(500)
  gifUrl?: string;
}

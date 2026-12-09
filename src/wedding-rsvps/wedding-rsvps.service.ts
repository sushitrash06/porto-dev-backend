import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, WeddingAttendance } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateWeddingRsvpDto,
  normalizeWeddingAttendance,
} from './dto/create-wedding-rsvp.dto';
import { UpdateWeddingRsvpDto } from './dto/update-wedding-rsvp.dto';

export interface FindAllWeddingRsvpQuery {
  attendance?: string;
  search?: string;
  page?: number;
  limit?: number;
  includeHidden?: boolean;
}

@Injectable()
export class WeddingRsvpsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateWeddingRsvpDto) {
    const message = dto.message?.trim() ?? '';
    const gifUrl = dto.gifUrl?.trim() || null;

    if (!message && !gifUrl) {
      throw new BadRequestException(
        'Ucapan & doa restu wajib diisi jika tidak memilih GIF',
      );
    }

    const attendance = dto.attendance ?? WeddingAttendance.HADIR;
    const defaultGuestCount =
      attendance === WeddingAttendance.TIDAK_HADIR ? 0 : 1;

    return this.prisma.weddingRsvp.create({
      data: {
        fullName: dto.fullName,
        attendance,
        guestCount: dto.guestCount ?? defaultGuestCount,
        message,
        gifUrl,
      },
    });
  }

  async findAll(query: FindAllWeddingRsvpQuery) {
    const page = Math.max(query.page || 1, 1);
    const limit = Math.min(Math.max(query.limit || 50, 1), 200);
    const skip = (page - 1) * limit;

    const normalizedAttendance = query.attendance
      ? normalizeWeddingAttendance(query.attendance)
      : undefined;

    const isValidAttendance =
      typeof normalizedAttendance === 'string' &&
      Object.values(WeddingAttendance).includes(
        normalizedAttendance as WeddingAttendance,
      );

    const where: Prisma.WeddingRsvpWhereInput = {
      ...(query.includeHidden ? {} : { isVisible: true }),
      ...(isValidAttendance
        ? { attendance: normalizedAttendance as WeddingAttendance }
        : {}),
      ...(query.search
        ? {
            OR: [
              {
                fullName: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              {
                message: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };

    const [data, total, summary] = await Promise.all([
      this.prisma.weddingRsvp.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.weddingRsvp.count({ where }),
      this.getSummary(query.includeHidden),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
      summary,
    };
  }

  async getSummary(includeHidden = false) {
    const visibilityFilter = includeHidden ? {} : { isVisible: true };

    const grouped = await this.prisma.weddingRsvp.groupBy({
      by: ['attendance'],
      where: visibilityFilter,
      _count: { _all: true },
      _sum: { guestCount: true },
    });

    let totalHadir = 0;
    let totalTidakHadir = 0;
    let totalRagu = 0;
    let totalTamuHadir = 0;

    for (const row of grouped) {
      if (row.attendance === WeddingAttendance.HADIR) {
        totalHadir = row._count._all;
        totalTamuHadir = row._sum.guestCount ?? 0;
      } else if (row.attendance === WeddingAttendance.TIDAK_HADIR) {
        totalTidakHadir = row._count._all;
      } else if (row.attendance === WeddingAttendance.RAGU) {
        totalRagu = row._count._all;
      }
    }

    return {
      totalRsvp: totalHadir + totalTidakHadir + totalRagu,
      totalHadir,
      totalTidakHadir,
      totalRagu,
      totalTamuHadir,
    };
  }

  async findOne(id: string) {
    const rsvp = await this.prisma.weddingRsvp.findUnique({
      where: { id },
    });

    if (!rsvp) {
      throw new NotFoundException(`Wedding RSVP with ID "${id}" not found`);
    }

    return rsvp;
  }

  async update(id: string, dto: UpdateWeddingRsvpDto) {
    await this.findOne(id);

    return this.prisma.weddingRsvp.update({
      where: { id },
      data: {
        ...(dto.fullName !== undefined && { fullName: dto.fullName }),
        ...(dto.attendance !== undefined && { attendance: dto.attendance }),
        ...(dto.guestCount !== undefined && { guestCount: dto.guestCount }),
        ...(dto.message !== undefined && { message: dto.message }),
        ...(dto.gifUrl !== undefined && { gifUrl: dto.gifUrl || null }),
        ...(dto.isVisible !== undefined && { isVisible: dto.isVisible }),
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    await this.prisma.weddingRsvp.delete({
      where: { id },
    });

    return {
      success: true,
      message: 'Wedding RSVP deleted successfully',
      id,
    };
  }
}

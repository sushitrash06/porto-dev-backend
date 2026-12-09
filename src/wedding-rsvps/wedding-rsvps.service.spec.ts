import {
  BadRequestException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { WeddingAttendance } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateWeddingRsvpDto } from './dto/create-wedding-rsvp.dto';
import { WeddingRsvpsService } from './wedding-rsvps.service';

describe('WeddingRsvpsService', () => {
  let service: WeddingRsvpsService;
  const mockPrisma = {
    weddingRsvp: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WeddingRsvpsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<WeddingRsvpsService>(WeddingRsvpsService);
  });

  it('should normalize Indonesian attendance labels and "1 Orang" via ValidationPipe', async () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true });
    const dto = await pipe.transform(
      {
        fullName: '  Tasya Khaerani  ',
        attendance: 'Hadir',
        guestCount: '1 Orang',
        message: '  Selamat menempuh hidup baru Azka & Yuditia!  ',
      },
      { type: 'body', metatype: CreateWeddingRsvpDto },
    );

    expect(dto.fullName).toBe('Tasya Khaerani');
    expect(dto.attendance).toBe(WeddingAttendance.HADIR);
    expect(dto.guestCount).toBe(1);
    expect(dto.message).toBe('Selamat menempuh hidup baru Azka & Yuditia!');
  });

  it('should create RSVP with default guestCount 0 when TIDAK_HADIR and guestCount omitted', async () => {
    mockPrisma.weddingRsvp.create.mockResolvedValue({
      id: 'rsvp-1',
      fullName: 'Budi',
      attendance: WeddingAttendance.TIDAK_HADIR,
      guestCount: 0,
      message: 'Maaf tidak bisa hadir, selamat berbahagia!',
    });

    const result = await service.create({
      fullName: 'Budi',
      attendance: WeddingAttendance.TIDAK_HADIR,
      message: 'Maaf tidak bisa hadir, selamat berbahagia!',
    });

    expect(mockPrisma.weddingRsvp.create).toHaveBeenCalledWith({
      data: {
        fullName: 'Budi',
        attendance: WeddingAttendance.TIDAK_HADIR,
        guestCount: 0,
        message: 'Maaf tidak bisa hadir, selamat berbahagia!',
        gifUrl: null,
      },
    });
    expect(result.guestCount).toBe(0);
  });

  it('should accept valid http/https gifUrl and allow GIF-only wishes', async () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true });
    const dto = await pipe.transform(
      {
        fullName: 'Rina',
        attendance: 'Hadir',
        guestCount: 1,
        message: '',
        gifUrl: '  https://media.tenor.com/example.gif  ',
      },
      { type: 'body', metatype: CreateWeddingRsvpDto },
    );

    expect(dto.gifUrl).toBe('https://media.tenor.com/example.gif');

    mockPrisma.weddingRsvp.create.mockResolvedValue({
      id: 'rsvp-gif',
      fullName: 'Rina',
      attendance: WeddingAttendance.HADIR,
      guestCount: 1,
      message: '',
      gifUrl: 'https://media.tenor.com/example.gif',
    });

    const created = await service.create(dto);
    expect(created.gifUrl).toBe('https://media.tenor.com/example.gif');

    await expect(
      pipe.transform(
        {
          fullName: 'Rina',
          gifUrl: 'javascript:alert(1)',
        },
        { type: 'body', metatype: CreateWeddingRsvpDto },
      ),
    ).rejects.toThrow();
  });

  it('should reject RSVP when both message and gifUrl are empty', async () => {
    await expect(
      service.create({
        fullName: 'Tasya',
        message: '   ',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should return paginated RSVPs and attendance summary', async () => {
    mockPrisma.weddingRsvp.findMany.mockResolvedValue([
      {
        id: '1',
        fullName: 'Tasya Khaerani',
        attendance: WeddingAttendance.HADIR,
        guestCount: 2,
        message: 'Selamat!',
      },
    ]);
    mockPrisma.weddingRsvp.count.mockResolvedValue(1);
    mockPrisma.weddingRsvp.groupBy.mockResolvedValue([
      {
        attendance: WeddingAttendance.HADIR,
        _count: { _all: 3 },
        _sum: { guestCount: 5 },
      },
      {
        attendance: WeddingAttendance.TIDAK_HADIR,
        _count: { _all: 1 },
        _sum: { guestCount: 0 },
      },
      {
        attendance: WeddingAttendance.RAGU,
        _count: { _all: 1 },
        _sum: { guestCount: 1 },
      },
    ]);

    const res = await service.findAll({ page: 1, limit: 10 });

    expect(res.data).toHaveLength(1);
    expect(res.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
    expect(res.summary).toEqual({
      totalRsvp: 5,
      totalHadir: 3,
      totalTidakHadir: 1,
      totalRagu: 1,
      totalTamuHadir: 5,
    });
  });

  it('should throw NotFoundException when RSVP does not exist on findOne/update/remove', async () => {
    mockPrisma.weddingRsvp.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
    await expect(
      service.update('missing-id', { fullName: 'Updated' }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.remove('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should update and delete an existing RSVP', async () => {
    const existing = {
      id: 'rsvp-1',
      fullName: 'Tasya',
      attendance: WeddingAttendance.HADIR,
      guestCount: 1,
      message: 'Selamat!',
      isVisible: true,
    };
    mockPrisma.weddingRsvp.findUnique.mockResolvedValue(existing);
    mockPrisma.weddingRsvp.update.mockResolvedValue({
      ...existing,
      isVisible: false,
    });
    mockPrisma.weddingRsvp.delete.mockResolvedValue(existing);

    const updated = await service.update('rsvp-1', { isVisible: false });
    expect(updated.isVisible).toBe(false);

    const deleted = await service.remove('rsvp-1');
    expect(deleted).toEqual({
      success: true,
      message: 'Wedding RSVP deleted successfully',
      id: 'rsvp-1',
    });
  });
});

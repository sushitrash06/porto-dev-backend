import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { WeddingAttendance } from '@prisma/client';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/detectors/roles.decorator';
import { WeddingRsvpsService } from './wedding-rsvps.service';
import { CreateWeddingRsvpDto } from './dto/create-wedding-rsvp.dto';
import { UpdateWeddingRsvpDto } from './dto/update-wedding-rsvp.dto';

@ApiTags('Wedding RSVP (Public & Admin)')
@Controller('wedding-rsvps')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
  }),
)
export class WeddingRsvpsController {
  constructor(private readonly weddingRsvpsService: WeddingRsvpsService) {}

  @ApiOperation({ summary: 'Submit RSVP & Ucapan Doa (Public)' })
  @Post()
  create(@Body() dto: CreateWeddingRsvpDto) {
    return this.weddingRsvpsService.create(dto);
  }

  @ApiOperation({
    summary: 'Get all Wedding RSVPs, wishes, and attendance summary (Public)',
  })
  @ApiQuery({
    name: 'attendance',
    required: false,
    enum: WeddingAttendance,
  })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'includeHidden', required: false, type: Boolean })
  @Get()
  findAll(
    @Query('attendance') attendance?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('includeHidden') includeHidden?: string,
  ) {
    return this.weddingRsvpsService.findAll({
      attendance,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 50,
      includeHidden: includeHidden === 'true',
    });
  }

  @ApiOperation({
    summary: 'Get Wedding RSVP attendance summary counts (Public)',
  })
  @Get('summary')
  getSummary() {
    return this.weddingRsvpsService.getSummary();
  }

  @ApiOperation({ summary: 'Get a single Wedding RSVP by ID (Public)' })
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.weddingRsvpsService.findOne(id);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update or hide/show a Wedding RSVP (Admin only)' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateWeddingRsvpDto) {
    return this.weddingRsvpsService.update(id, dto);
  }

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a Wedding RSVP (Admin only)' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.weddingRsvpsService.remove(id);
  }
}

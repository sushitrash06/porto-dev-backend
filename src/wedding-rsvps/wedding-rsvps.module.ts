import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { WeddingRsvpsController } from './wedding-rsvps.controller';
import { WeddingRsvpsService } from './wedding-rsvps.service';

@Module({
  imports: [PrismaModule],
  controllers: [WeddingRsvpsController],
  providers: [WeddingRsvpsService],
  exports: [WeddingRsvpsService],
})
export class WeddingRsvpsModule {}

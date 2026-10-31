import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { PortfolioService } from './portfolio.service';

@ApiTags('Portfolio (Public)')
@Controller('portfolio')
export class PortfolioController {
    constructor(
        private readonly portfolioService: PortfolioService,
    ) { }

    @ApiOperation({ summary: 'Get full public portfolio (profile, experiences, and projects) for a user' })
    @ApiQuery({ name: 'type', required: false, enum: ['personal', 'business'], description: 'Request personal or business portfolio specifically' })
    @Get(':userId')
    getPublicPortfolio(
        @Param('userId') userId: string,
        @Query('type') type?: string,
    ) {
        return this.portfolioService.getPublicPortfolio(userId, type);
    }
}
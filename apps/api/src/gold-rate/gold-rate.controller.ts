import { Body, Controller, Get, Post, Put, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, Max, Min, ValidateIf } from 'class-validator';
import { CurrentUser } from '../common/current-user.decorator';
import { AuthUser, JwtAuthGuard } from '../common/jwt-auth.guard';
import { Roles, RolesGuard } from '../common/roles.guard';
import { SettingsService } from '../common/settings.service';
import { GoldRateService } from './gold-rate.service';

class ManualRateDto {
  @IsNumber() @Min(1) pricePerGram: number;
}

class RateSettingsDto {
  @IsOptional() @IsNumber() @Min(0) @Max(20) buyMarginPct?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(20) sellMarginPct?: number;
  @IsOptional() @IsInt() @Min(30) @Max(3600) priceLockSeconds?: number;
  /** null clears the override */
  @IsOptional() @ValidateIf((_o, v) => v !== null) @IsNumber() @Min(1) manualOverride?: number | null;
}

class HistoryQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(366) days?: number;
}

@Controller('gold-rate')
export class GoldRateController {
  constructor(private readonly rates: GoldRateService, private readonly settings: SettingsService) {}

  @Get()
  current() {
    return this.rates.quote();
  }

  @Get('history')
  history(@Query() q: HistoryQuery) {
    return this.rates.history(q.days ?? 30);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  setManual(@Body() dto: ManualRateDto, @CurrentUser() user: AuthUser) {
    return this.rates.recordManual(dto.pricePerGram, user.id);
  }

  @Put('settings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async updateSettings(@Body() dto: RateSettingsDto) {
    if (dto.buyMarginPct !== undefined) await this.settings.set('rate.buyMarginPct', dto.buyMarginPct);
    if (dto.sellMarginPct !== undefined) await this.settings.set('rate.sellMarginPct', dto.sellMarginPct);
    if (dto.priceLockSeconds !== undefined) await this.settings.set('rate.priceLockSeconds', dto.priceLockSeconds);
    if (dto.manualOverride !== undefined) await this.settings.set('rate.manualOverride', dto.manualOverride);
    return this.rates.quote();
  }
}

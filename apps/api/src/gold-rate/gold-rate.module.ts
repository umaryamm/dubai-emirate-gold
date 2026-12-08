import { Module } from '@nestjs/common';
import { GoldRateController } from './gold-rate.controller';
import { GoldRateService } from './gold-rate.service';

@Module({
  controllers: [GoldRateController],
  providers: [GoldRateService],
  exports: [GoldRateService],
})
export class GoldRateModule {}

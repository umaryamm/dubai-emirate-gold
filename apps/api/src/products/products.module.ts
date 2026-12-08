import { Module } from '@nestjs/common';
import { GoldRateModule } from '../gold-rate/gold-rate.module';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [GoldRateModule],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}

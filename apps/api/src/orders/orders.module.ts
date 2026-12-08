import { Module } from "@nestjs/common";
import { GoldRateModule } from "../gold-rate/gold-rate.module";
import { WorkersModule } from "../workers/workers.module";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";

@Module({
  imports: [GoldRateModule, WorkersModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}

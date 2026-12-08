import { Module } from '@nestjs/common';
import { CommissionService } from './commission.service';
import { WorkersController } from './workers.controller';
import { WorkersService } from './workers.service';

@Module({
  controllers: [WorkersController],
  providers: [CommissionService, WorkersService],
  exports: [CommissionService],
})
export class WorkersModule {}
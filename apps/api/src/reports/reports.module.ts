import { Module } from '@nestjs/common';
import { PublicReportsController } from './public-reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  controllers: [PublicReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}

import { Module } from '@nestjs/common';
import { PublicReportsController } from './public-reports.controller.js';
import { PhotoStorage } from '../photos/photo-storage.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  controllers: [PublicReportsController, ReportsController],
  providers: [ReportsService, PhotoStorage],
  exports: [ReportsService],
})
export class ReportsModule {}

import { Body, Controller, Get, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { createReportSchema } from '@cityinsight/shared';
import { Public } from '../auth/access.js';
import { parseReport, PhotoUpload } from './report-input.js';
import { ReportsService } from './reports.service.js';

/** Unauthenticated routes: the only ones the public web forwards. */
@Public()
@Controller('api/public')
export class PublicReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('categories')
  categories() {
    return this.reports.listCategories();
  }

  @Get('actions')
  actions() {
    return this.reports.publicActions();
  }

  @Post('reports')
  @UseGuards(ThrottlerGuard)
  @UseInterceptors(PhotoUpload)
  create(@Body() body: unknown, @UploadedFile() photo?: Express.Multer.File) {
    return this.reports.create(parseReport(createReportSchema, body), photo?.buffer);
  }
}

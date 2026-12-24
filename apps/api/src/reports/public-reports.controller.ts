import { BadRequestException, Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { createReportSchema } from '@cityinsight/shared';
import { Public } from '../auth/access.js';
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

  @Post('reports')
  @UseGuards(ThrottlerGuard)
  create(@Body() body: unknown) {
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      const fields = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? 'body')))];
      throw new BadRequestException({ fields });
    }
    return this.reports.create(parsed.data);
  }
}

import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { reportFiltersSchema } from '@cityinsight/shared';
import { Roles } from '../auth/access.js';
import { ReportsService } from './reports.service.js';

/** Reports are private: managers and admins only (RNF-04). */
@Controller('api/reports')
@Roles('manager', 'admin')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get()
  list(@Query() query: unknown) {
    const filters = reportFiltersSchema.safeParse(query);
    if (!filters.success) throw new BadRequestException();
    return this.reports.list(filters.data);
  }
}

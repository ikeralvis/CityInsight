import { BadRequestException, Controller, Get, Header, Module, Query } from '@nestjs/common';
import { analyticsFiltersSchema } from '@cityinsight/shared';
import { Roles } from '../auth/access.js';
import { AnalyticsService } from './analytics.service.js';

function parse(query: unknown) {
  const input = analyticsFiltersSchema.safeParse(query);
  if (!input.success) throw new BadRequestException();
  return input.data;
}

@Controller('api/analytics')
@Roles('manager', 'admin')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get()
  summary(@Query() query: unknown) {
    return this.analytics.summary(parse(query));
  }

  @Get('export')
  @Header('content-type', 'text/csv; charset=utf-8')
  export(@Query() query: unknown) {
    return this.analytics.csv(parse(query));
  }
}

@Module({ controllers: [AnalyticsController], providers: [AnalyticsService] })
export class AnalyticsModule {}

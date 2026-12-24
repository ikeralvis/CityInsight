import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { createWorkerReportSchema, reportFiltersSchema, type SessionUser } from '@cityinsight/shared';
import { CurrentUser, Roles } from '../auth/access.js';
import { parseReport, PhotoUpload } from './report-input.js';
import { ReportsService } from './reports.service.js';

/** Reports are private: managers and admins only (RNF-04). Workers can only send theirs. */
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

  @Post()
  @Roles('worker', 'manager', 'admin')
  @UseInterceptors(PhotoUpload)
  create(@Body() body: unknown, @CurrentUser() user: SessionUser, @UploadedFile() photo?: Express.Multer.File) {
    return this.reports.createByStaff(parseReport(createWorkerReportSchema, body), user.id, photo?.buffer);
  }

  @Get(':id/photo')
  @Header('cache-control', 'private, no-store')
  @Header('x-content-type-options', 'nosniff')
  async photo(@Param('id', ParseUUIDPipe) id: string) {
    return new StreamableFile(await this.reports.readPhoto(id), { type: 'image/jpeg' });
  }
}

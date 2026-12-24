import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { createWorkerReportSchema, prioritySchema, publicationSchema, reportFiltersSchema, reportStatusSchema, type SessionUser } from '@cityinsight/shared';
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

  @Get(':id')
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.reports.detail(id);
  }

  @Post(':id/status')
  @HttpCode(200)
  changeStatus(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentUser() user: SessionUser) {
    const input = reportStatusSchema.safeParse(body);
    if (!input.success) throw new BadRequestException();
    return this.reports.changeStatus(id, input.data.status, user.id);
  }

  @Post(':id/priority')
  @HttpCode(200)
  setPriority(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const input = prioritySchema.safeParse(body);
    if (!input.success) throw new BadRequestException();
    return this.reports.setPriority(id, input.data.value);
  }

  @Post(':id/publication')
  @HttpCode(200)
  publish(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentUser() user: SessionUser) {
    const input = publicationSchema.safeParse(body);
    if (!input.success) throw new BadRequestException();
    return this.reports.publish(id, input.data, user.id);
  }

  @Post(':id/publication/withdraw')
  @HttpCode(200)
  unpublish(@Param('id', ParseUUIDPipe) id: string) {
    return this.reports.unpublish(id);
  }

  @Get(':id/photo')
  @Header('cache-control', 'private, no-store')
  @Header('x-content-type-options', 'nosniff')
  async photo(@Param('id', ParseUUIDPipe) id: string) {
    return new StreamableFile(await this.reports.readPhoto(id), { type: 'image/jpeg' });
  }
}

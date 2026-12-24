import { Module } from '@nestjs/common';
import { DatasetsController } from './datasets.controller.js';
import { DatasetsService, DOWNLOAD } from './datasets.service.js';
import { download } from './sources.js';

@Module({
  controllers: [DatasetsController],
  providers: [DatasetsService, { provide: DOWNLOAD, useValue: download }],
})
export class DatasetsModule {}

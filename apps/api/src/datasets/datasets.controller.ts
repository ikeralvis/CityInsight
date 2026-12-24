import { Controller, Get, HttpCode, NotFoundException, Param, Post } from '@nestjs/common';
import { DATASET_KEYS, type DatasetKey } from '@cityinsight/shared';
import { Roles } from '../auth/access.js';
import { DatasetsService } from './datasets.service.js';

function datasetKey(value: string): DatasetKey {
  const key = DATASET_KEYS.find((k) => k === value);
  if (!key) throw new NotFoundException();
  return key;
}

@Controller('api/datasets')
@Roles('manager', 'admin')
export class DatasetsController {
  constructor(private readonly datasets: DatasetsService) {}

  @Get(':key')
  read(@Param('key') key: string) {
    return this.datasets.read(datasetKey(key));
  }

  @Post(':key/import')
  @HttpCode(200)
  import(@Param('key') key: string) {
    return this.datasets.refresh(datasetKey(key));
  }
}

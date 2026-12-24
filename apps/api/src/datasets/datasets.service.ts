import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { Dataset, DatasetKey } from '@cityinsight/shared';
import { eq } from 'drizzle-orm';
import { DB, type Database } from '../db/db.module.js';
import { datasets } from '../db/schema.js';
import { SOURCES, type Download } from './sources.js';

export const DOWNLOAD = Symbol('DOWNLOAD');

@Injectable()
export class DatasetsService {
  private readonly logger = new Logger(DatasetsService.name);
  private readonly running = new Map<DatasetKey, Promise<void>>();

  constructor(
    @Inject(DB) private readonly db: Database,
    @Inject(DOWNLOAD) private readonly get: Download,
  ) {}

  /** The stored copy, refreshed first when it is older than the source allows. */
  async read(key: DatasetKey): Promise<Dataset> {
    const stored = await this.find(key);
    if (stored && Date.now() - stored.fetchedAt.getTime() < SOURCES[key].maxAgeMs) return this.present(key, stored);
    return this.refresh(key);
  }

  /** Replaces the copy. If the source fails, the previous one is kept and returned. */
  async refresh(key: DatasetKey): Promise<Dataset> {
    try {
      await this.importOnce(key);
    } catch (error) {
      this.logger.error(`Import of ${key} failed: ${String(error)}`);
    }
    const stored = await this.find(key);
    if (!stored) throw new ServiceUnavailableException();
    return this.present(key, stored);
  }

  /** Concurrent requests share one download. */
  private importOnce(key: DatasetKey) {
    let pending = this.running.get(key);
    if (!pending) {
      pending = this.import(key).finally(() => this.running.delete(key));
      this.running.set(key, pending);
    }
    return pending;
  }

  private async import(key: DatasetKey) {
    const features = await SOURCES[key].read(this.get);
    if (features.length === 0 && !SOURCES[key].allowEmpty) throw new Error('the source returned no data');
    const values = { features, fetchedAt: new Date() };
    await this.db.insert(datasets).values({ key, ...values }).onConflictDoUpdate({ target: datasets.key, set: values });
  }

  private async find(key: DatasetKey) {
    const [row] = await this.db.select().from(datasets).where(eq(datasets.key, key));
    return row;
  }

  private present(key: DatasetKey, row: { features: unknown; fetchedAt: Date }): Dataset {
    return {
      key,
      sourceUrl: SOURCES[key].url,
      licence: SOURCES[key].licence,
      fetchedAt: row.fetchedAt.toISOString(),
      features: row.features as Dataset['features'],
    };
  }
}

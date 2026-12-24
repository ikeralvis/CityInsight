import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AnalyticsModule } from './analytics/analytics.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CitizensModule } from './citizens/citizens.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { DatasetsModule } from './datasets/datasets.module.js';
import { DbModule } from './db/db.module.js';
import { MailModule } from './mail/mail.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { UsersModule } from './users/users.module.js';

const ONE_HOUR_MS = 60 * 60 * 1000;

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      useFactory: () => [{ ttl: ONE_HOUR_MS, limit: Number(process.env.REPORT_RATE_LIMIT ?? 5) }],
    }),
    DbModule,
    AuthModule,
    ReportsModule,
    CitizensModule,
    MailModule,
    UsersModule,
    DashboardModule,
    AnalyticsModule,
    DatasetsModule,
  ],
})
export class AppModule {}

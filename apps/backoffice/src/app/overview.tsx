'use client';

import type { ReportSummary } from '@cityinsight/shared';
import { Card, SectionTitle, Text } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

const WEEKS = 8;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Where the open reports are, how many came in and what to look at first. */
export function Overview({ reports }: { reports: ReportSummary[] }) {
  const t = useTranslations('overview');
  const categoryName = useTranslations('categories');
  const open = reports.filter((r) => r.status !== 'resolved' && r.status !== 'discarded');

  const byCategory = [...open.reduce((m, r) => m.set(r.categorySlug, (m.get(r.categorySlug) ?? 0) + 1), new Map<ReportSummary['categorySlug'], number>())].sort((a, b) => b[1] - a[1]);
  const most = byCategory[0]?.[1] ?? 1;

  const now = Date.now();
  // Oldest first; the last bar is the past seven days.
  const weekly = Array.from({ length: WEEKS }, (_, i) => {
    const ago = WEEKS - 1 - i;
    return reports.filter((r) => Math.floor((now - Date.parse(r.createdAt)) / WEEK_MS) === ago).length;
  });
  const peak = Math.max(...weekly, 1);

  const urgent = open.filter((r) => r.priority).sort((a, b) => b.priority!.value - a.priority!.value).slice(0, 5);

  return (
    <div className="grid gap-3 xl:grid-cols-3">
      <Card className="flex flex-col gap-4">
        <SectionTitle>{t('byCategory')}</SectionTitle>
        <ul className="flex flex-col gap-2.5">
          {byCategory.map(([slug, count]) => (
            <li key={slug} className="grid grid-cols-[1fr_auto] gap-x-3 text-sm">
              <span>{categoryName(slug)}</span>
              <span className="font-semibold tabular-nums">{count}</span>
              <span aria-hidden className="col-span-2 mt-1 h-1.5 rounded-full bg-subtle">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${(count / most) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col gap-4">
        <SectionTitle>{t('weekly')}</SectionTitle>
        <ol className="flex min-h-48 flex-1 items-end gap-2">
          {weekly.map((count, i) => (
            <li key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs tabular-nums">{count}</span>
              <span aria-hidden className="w-full rounded-t-sm bg-primary" style={{ height: `${(count / peak) * 80}%` }} />
              <span className="sr-only">{t('weeksAgo', { count: WEEKS - 1 - i })}</span>
            </li>
          ))}
        </ol>
        <Text muted>{t('weeklyNote', { count: WEEKS })}</Text>
      </Card>

      <Card className="flex flex-col gap-4">
        <SectionTitle>{t('urgent')}</SectionTitle>
        <ul className="flex flex-col divide-y divide-line">
          {urgent.map((r) => (
            <li key={r.id}>
              <Link href={`/reports/${r.id}`} className="grid grid-cols-[2.5rem_1fr] items-center gap-3 rounded-control py-2 text-sm hover:bg-subtle">
                <span className="text-center text-lg font-semibold tabular-nums text-primary">{r.priority!.value}</span>
                <span>
                  <span className="line-clamp-1">{r.description}</span>
                  <span className="text-xs text-muted">{categoryName(r.categorySlug)}{r.isSimulated && `. ${t('simulated')}`}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

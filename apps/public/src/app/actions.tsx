import type { PublicAction, ReportStatus } from '@cityinsight/shared';
import { Badge, type Tone } from '@cityinsight/ui';
import { getFormatter, getTranslations } from 'next-intl/server';

/** What the city hall has published, or null if the API cannot be reached. */
export async function loadActions(): Promise<PublicAction[] | null> {
  try {
    const res = await fetch(`${process.env.API_URL ?? 'http://localhost:3001'}/api/public/actions`, { cache: 'no-store' });
    return res.ok ? ((await res.json()) as PublicAction[]) : null;
  } catch {
    return null;
  }
}

const TONES: Partial<Record<ReportStatus, Tone>> = { in_review: 'warning', accepted: 'info', resolved: 'success' };

export async function ActionList({ actions }: { actions: PublicAction[] }) {
  const categoryName = await getTranslations('categories');
  const statusName = await getTranslations('statuses');
  const t = await getTranslations('actions');
  const format = await getFormatter();

  return (
    <ul className="divide-y divide-line">
      {actions.map((a, i) => (
        <li key={i} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{t('title', { category: categoryName(a.categorySlug), zone: a.zone })}</h3>
            <Badge tone={TONES[a.status]}>{statusName(a.status)}</Badge>
          </div>
          <p className="leading-7">{a.note}</p>
          <p className="text-sm text-muted">
            {t('updated', { date: format.dateTime(new Date(a.publishedAt), { dateStyle: 'long', timeZone: 'Europe/Madrid' }) })}
            {a.isSimulated && `. ${t('simulated')}`}
          </p>
        </li>
      ))}
    </ul>
  );
}

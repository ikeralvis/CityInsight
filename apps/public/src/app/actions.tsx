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
    <ul className="flex flex-col gap-8">
      {actions.map((a, i) => (
        <li key={i} className="flex flex-col items-start gap-2">
          {/* The zone reads like a street-name plate. */}
          <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold">
            <span className="rounded-md bg-dusk p-1 text-white">
              <span className="block rounded-sm border border-white/70 px-2 font-display">{a.zone}</span>
            </span>
            <span>{categoryName(a.categorySlug)}</span>
          </h3>
          <p className="leading-7">{a.note}</p>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <Badge tone={TONES[a.status]}>{statusName(a.status)}</Badge>
            {t('updated', { date: format.dateTime(new Date(a.publishedAt), { dateStyle: 'long', timeZone: 'Europe/Madrid' }) })}
            {a.isSimulated && `. ${t('simulated')}`}
          </p>
        </li>
      ))}
    </ul>
  );
}

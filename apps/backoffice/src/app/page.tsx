'use client';

import { REPORT_STATUSES, type Category, type ReportSummary } from '@cityinsight/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Nav, useSession } from './session';

const NO_FILTERS = { categoryId: '', status: '', from: '', to: '' };

export default function ReportsPage() {
  const t = useTranslations('reports');
  const statusName = useTranslations('statuses');
  const categoryName = useTranslations('categories');
  const format = useFormatter();
  const router = useRouter();
  const urgencyName = useTranslations('urgencies');
  const user = useSession();
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [error, setError] = useState<'forbidden' | 'failed' | null>(null);

  useEffect(() => {
    fetch('/api/public/categories')
      .then((res) => (res.ok ? (res.json() as Promise<Category[]>) : []))
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    fetch(`/api/reports?${query}`, { signal: abort.signal })
      .then(async (res) => {
        if (res.status === 401) return router.replace('/login');
        if (!res.ok) return setError(res.status === 403 ? 'forbidden' : 'failed');
        setError(null);
        setReports((await res.json()) as ReportSummary[]);
      })
      .catch(() => {
        if (!abort.signal.aborted) setError('failed');
      });
    return () => abort.abort();
  }, [filters, router]);

  // Workers cannot see reports: their home is the form.
  useEffect(() => {
    if (user?.role === 'worker') router.replace('/new');
  }, [user, router]);

  const set = (name: keyof typeof NO_FILTERS) => (event: { target: { value: string } }) =>
    setFilters((current) => ({ ...current, [name]: event.target.value }));

  return (
    <main style={{ padding: 16 }}>
      <Nav user={user} />
      <h1>{t('heading')}</h1>
      {error ? (
        <p role="alert">{t(error)}</p>
      ) : (
        <>
          <p>
            <label>
              {t('category')}{' '}
              <select value={filters.categoryId} onChange={set('categoryId')}>
                <option value="">{t('all')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{categoryName(c.slug)}</option>
                ))}
              </select>
            </label>{' '}
            <label>
              {t('status')}{' '}
              <select value={filters.status} onChange={set('status')}>
                <option value="">{t('all')}</option>
                {REPORT_STATUSES.map((s) => (
                  <option key={s} value={s}>{statusName(s)}</option>
                ))}
              </select>
            </label>{' '}
            <label>{t('from')} <input type="date" value={filters.from} onChange={set('from')} /></label>{' '}
            <label>{t('to')} <input type="date" value={filters.to} onChange={set('to')} /></label>
          </p>
          {reports && (
            <>
              <p aria-live="polite">{t('count', { count: reports.length })}</p>
              <table border={1} cellPadding={6}>
                <thead>
                  <tr>
                    <th>{t('date')}</th>
                    <th>{t('category')}</th>
                    <th>{t('description')}</th>
                    <th>{t('location')}</th>
                    <th>{t('status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r) => (
                    <tr key={r.id}>
                      <td>
                        {format.dateTime(new Date(r.createdAt), {
                          dateStyle: 'short',
                          timeStyle: 'short',
                          timeZone: 'Europe/Madrid',
                        })}
                      </td>
                      <td>{categoryName(r.categorySlug)}</td>
                      <td>
                        {r.isSimulated && <strong>[{t('simulated')}] </strong>}
                        {r.description}
                        {r.fromWorker && (
                          <div>
                            <em>{t('worker')}</em>
                            {r.observedUrgency && ` · ${t('urgency', { value: urgencyName(r.observedUrgency) })}`}
                            {r.actionTaken && ` · ${t('actionTaken', { value: r.actionTaken })}`}
                          </div>
                        )}
                        {r.hasPhoto && (
                          <div>
                            <a href={`/api/reports/${r.id}/photo`} target="_blank" rel="noreferrer">{t('photo')}</a>
                          </div>
                        )}
                      </td>
                      <td>{r.location.lat.toFixed(5)}, {r.location.lng.toFixed(5)}</td>
                      <td>{statusName(r.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </>
      )}
    </main>
  );
}

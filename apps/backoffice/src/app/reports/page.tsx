'use client';

import { REPORT_STATUSES, type Category, type ReportSummary } from '@cityinsight/shared';
import {
  Alert,
  Badge,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  SkeletonRows,
  Table,
  TableBody,
  TableHead,
  Td,
  Th,
} from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from '../app-shell';
import { STATUS_TONES } from '../report-status';
import { useSession } from '../session';

const NO_FILTERS = { categoryId: '', status: '', from: '', to: '', sort: 'priority' };

export default function ReportsPage() {
  const t = useTranslations('reports');
  const statusName = useTranslations('statuses');
  const categoryName = useTranslations('categories');
  const format = useFormatter();
  const router = useRouter();
  const urgencyName = useTranslations('urgencies');
  const user = useSession();
  const [categories, setCategories] = useState<Category[]>([]);
  // Alerts link here with a category already chosen.
  const categoryId = useSearchParams().get('categoryId') ?? '';
  const [filters, setFilters] = useState({ ...NO_FILTERS, categoryId });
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
    <AppShell user={user}>
      <PageHeader title={t('heading')} description={reports && !error ? <span aria-live="polite">{t('count', { count: reports.length })}</span> : undefined} />
      {error ? (
        <Alert tone="danger">{t(error)}</Alert>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <Field label={t('sort')} htmlFor="sort" className="w-44">
              <Select id="sort" value={filters.sort} onChange={set('sort')}>
                <option value="priority">{t('byPriority')}</option>
                <option value="date">{t('byDate')}</option>
              </Select>
            </Field>
            <Field label={t('category')} htmlFor="category" className="w-52">
              <Select id="category" value={filters.categoryId} onChange={set('categoryId')}>
                <option value="">{t('all')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{categoryName(c.slug)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('status')} htmlFor="status" className="w-44">
              <Select id="status" value={filters.status} onChange={set('status')}>
                <option value="">{t('all')}</option>
                {REPORT_STATUSES.map((s) => (
                  <option key={s} value={s}>{statusName(s)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('from')} htmlFor="from" className="w-40">
              <Input id="from" type="date" value={filters.from} onChange={set('from')} />
            </Field>
            <Field label={t('to')} htmlFor="to" className="w-40">
              <Input id="to" type="date" value={filters.to} onChange={set('to')} />
            </Field>
          </div>
          {!reports && <Loading label={t('loading')}><SkeletonRows rows={8} /></Loading>}
          {reports && (
            <Table>
              <TableHead>
                <tr>
                  <Th>{t('description')}</Th>
                  <Th>{t('priority')}</Th>
                  <Th>{t('category')}</Th>
                  <Th>{t('date')}</Th>
                  <Th>{t('location')}</Th>
                  <Th>{t('status')}</Th>
                </tr>
              </TableHead>
              <TableBody>
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-subtle">
                    <Td>
                      <div className="flex flex-col items-start gap-1">
                        <Link href={`/reports/${r.id}`} className="font-medium hover:text-primary hover:underline">{r.description}</Link>
                        {r.isSimulated && <Badge tone="warning">{t('simulated')}</Badge>}
                        {r.fromWorker && (
                          <span className="text-xs text-muted">
                            {t('worker')}
                            {r.observedUrgency && ` · ${t('urgency', { value: urgencyName(r.observedUrgency) })}`}
                            {r.actionTaken && ` · ${t('actionTaken', { value: r.actionTaken })}`}
                          </span>
                        )}
                        {r.hasPhoto && (
                          <a href={`/api/reports/${r.id}/photo`} target="_blank" rel="noreferrer" className="text-xs font-medium text-primary underline">
                            {t('photo')}
                          </a>
                        )}
                      </div>
                    </Td>
                    <Td className="tabular-nums">
                      {r.priority ? (
                        <>
                          <span className="font-semibold">{r.priority.value}</span>
                          <span className="block text-xs text-muted">
                            {r.priority.manual ? t('manual') : `${r.priority.weight} × ${r.priority.similar}`}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted">{t('closed')}</span>
                      )}
                    </Td>
                    <Td>{categoryName(r.categorySlug)}</Td>
                    <Td className="whitespace-nowrap">
                      {format.dateTime(new Date(r.createdAt), { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' })}
                    </Td>
                    <Td className="text-xs text-muted tabular-nums">{r.location.lat.toFixed(5)}, {r.location.lng.toFixed(5)}</Td>
                    <Td>
                      <Badge tone={STATUS_TONES[r.status]}>{statusName(r.status)}</Badge>
                    </Td>
                  </tr>
                ))}
              </TableBody>
            </Table>
          )}
        </>
      )}
    </AppShell>
  );
}

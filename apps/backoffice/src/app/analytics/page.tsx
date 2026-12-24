'use client';

import { ANALYTICS_WEEKS, type Analytics, type Category, type Dataset, type NoiseReading, type PeriodTotals, type TrafficReading } from '@cityinsight/shared';
import { Alert, Badge, Button, buttonVariants, Card, Field, Loading, PageHeader, Skeleton, SectionTitle, Select, StatCard, Table, TableBody, TableHead, Td, Text, Th } from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AppShell } from '../app-shell';
import { CityMap, HEAT_COLORS, heatColor } from '../map/city-map';
import { STATUS_TONES } from '../report-status';
import { useSession } from '../session';
import { BarList, WeeklyChart } from './charts';

export default function AnalyticsPage() {
  const t = useTranslations('analytics');
  const tMap = useTranslations('map');
  const categoryName = useTranslations('categories');
  const statusName = useTranslations('statuses');
  const format = useFormatter();
  const router = useRouter();
  const user = useSession();
  const [weeks, setWeeks] = useState(12);
  const [categoryId, setCategoryId] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<Analytics | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState({ noise: false, traffic: false });
  const [noise, setNoise] = useState<Dataset<NoiseReading> | null>(null);
  const [traffic, setTraffic] = useState<Dataset<TrafficReading> | null>(null);
  const query = new URLSearchParams({ weeks: String(weeks), ...(categoryId && { categoryId }) }).toString();

  useEffect(() => {
    fetch('/api/public/categories')
      .then((res) => (res.ok ? (res.json() as Promise<Category[]>) : []))
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/analytics?${query}`, { signal: abort.signal })
      .then(async (res) => {
        if (res.status === 401) return router.replace('/login');
        if (!res.ok) return setFailed(true);
        setFailed(false);
        setData((await res.json()) as Analytics);
      })
      .catch(() => {
        if (!abort.signal.aborted) setFailed(true);
      });
    return () => abort.abort();
  }, [query, router]);

  // Open data layers are downloaded only if someone switches them on.
  useEffect(() => {
    const load = <P,>(key: 'noise' | 'traffic', set: (d: Dataset<P>) => void) =>
      fetch(`/api/datasets/${key}`)
        .then(async (res) => res.ok && set((await res.json()) as Dataset<P>))
        .catch(() => {});
    if (shown.noise && !noise) void load<NoiseReading>('noise', setNoise);
    if (shown.traffic && !traffic) void load<TrafficReading>('traffic', setTraffic);
  }, [shown, noise, traffic]);

  useEffect(() => {
    if (user?.role === 'worker') router.replace('/new');
  }, [user, router]);

  const layers = useMemo(
    () => ({ reports: null, noise: shown.noise ? noise : null, traffic: shown.traffic ? traffic : null, cells: data?.cells ?? null }),
    [shown, noise, traffic, data],
  );

  const number = (value: number) => format.number(value, { maximumFractionDigits: 1 });
  const day = (iso: string) => format.dateTime(new Date(iso), { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' });
  const compare = (key: keyof PeriodTotals) => {
    const before = data!.previous[key];
    return before === null ? t('noPrevious') : t('previous', { value: number(before) });
  };
  const time = (value: number | null) => (value === null ? '—' : t('days', { value: number(value) }));
  const max = data?.cells[0]?.count ?? 0;

  return (
    <AppShell user={user}>
      <PageHeader
        title={t('heading')}
        description={t('lead')}
        actions={
          <div className="flex gap-2 print:hidden">
            <a href={`/api/analytics/export?${query}`} download="avisos.csv" className={buttonVariants({ variant: 'secondary' })}>{t('csv')}</a>
            <Button variant="secondary" onClick={() => window.print()}>{t('print')}</Button>
          </div>
        }
      />
      <div className="flex flex-wrap gap-3 print:hidden">
        <Field label={t('period')} htmlFor="period" className="w-44">
          <Select id="period" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
            {ANALYTICS_WEEKS.map((w) => <option key={w} value={w}>{t('weeks', { count: w })}</option>)}
          </Select>
        </Field>
        <Field label={t('category')} htmlFor="category" className="w-52">
          <Select id="category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">{t('all')}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{categoryName(c.slug)}</option>)}
          </Select>
        </Field>
      </div>
      {/* On paper the filters are hidden, so say what was chosen. */}
      <p className="hidden text-sm print:block">
        {t('weeks', { count: weeks })}, {categoryId ? categoryName(categories.find((c) => String(c.id) === categoryId)?.slug ?? 'other') : t('all')}
      </p>
      {failed && <Alert tone="danger">{t('failed')}</Alert>}

      {!data && !failed && (
        <Loading label={t('loading')}>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-card" />)}
          </div>
          <Skeleton className="h-80 rounded-card" />
        </Loading>
      )}

      {data && (
        <>
          {data.simulated > 0 && <Alert tone="warning">{t('simulated', { count: data.simulated, total: data.current.received })}</Alert>}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            <StatCard label={t('received')} value={data.current.received} hint={compare('received')} />
            <StatCard label={t('resolved')} value={data.current.resolved} hint={compare('resolved')} />
            <StatCard label={t('toReview')} value={time(data.current.daysToReview)} hint={compare('daysToReview')} />
            <StatCard label={t('toResolve')} value={time(data.current.daysToResolve)} hint={compare('daysToResolve')} />
          </div>

          <Card className="flex flex-col gap-4">
            <SectionTitle>{t('evolution')}</SectionTitle>
            <WeeklyChart
              weeks={data.weekly.map((w) => ({ label: day(w.start), received: w.received, resolved: w.resolved }))}
              names={{ received: t('received'), resolved: t('resolved') }}
            />
            <details className="text-sm">
              <summary className="min-h-8 cursor-pointer font-medium text-primary">{t('asTable')}</summary>
              <Table>
                <TableHead><tr><Th>{t('weekFrom')}</Th><Th>{t('received')}</Th><Th>{t('resolved')}</Th></tr></TableHead>
                <TableBody>
                  {data.weekly.map((w) => (
                    <tr key={w.start}><Td>{day(w.start)}</Td><Td className="tabular-nums">{w.received}</Td><Td className="tabular-nums">{w.resolved}</Td></tr>
                  ))}
                </TableBody>
              </Table>
            </details>
          </Card>

          <div className="grid items-start gap-3 lg:grid-cols-2">
            <Card className="flex flex-col gap-4">
              <SectionTitle>{t('byCategory')}</SectionTitle>
              {data.byCategory.length === 0 && <Text muted>{t('empty')}</Text>}
              <BarList items={data.byCategory.map((c) => ({ label: categoryName(c.categorySlug), value: c.count, note: t('before', { value: c.previous }) }))} />
            </Card>
            <Card className="flex flex-col gap-4">
              <SectionTitle>{t('byStatus')}</SectionTitle>
              {data.byStatus.length === 0 && <Text muted>{t('empty')}</Text>}
              <BarList items={data.byStatus.map((s) => ({ label: statusName(s.status), value: s.count }))} />
            </Card>
          </div>

          <section aria-labelledby="stalled" className="flex flex-col gap-3">
            <SectionTitle id="stalled">{t('stalled')}</SectionTitle>
            <Text muted>{t('stalledHelp')}</Text>
            {data.stalled.length === 0 ? (
              <Text muted>{t('noStalled')}</Text>
            ) : (
              <Table>
                <TableHead><tr><Th>{t('report')}</Th><Th>{t('category')}</Th><Th>{t('status')}</Th><Th>{t('idle')}</Th></tr></TableHead>
                <TableBody>
                  {data.stalled.map((r) => (
                    <tr key={r.id}>
                      <Td><Link href={`/reports/${r.id}`} className="font-medium hover:text-primary hover:underline">{r.description}</Link></Td>
                      <Td>{categoryName(r.categorySlug)}</Td>
                      <Td><Badge tone={STATUS_TONES[r.status]}>{statusName(r.status)}</Badge></Td>
                      <Td className="tabular-nums">{t('days', { value: r.idleDays })}</Td>
                    </tr>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>

          <section aria-labelledby="hotspots" className="flex flex-col gap-3">
            <SectionTitle id="hotspots">{t('hotspots')}</SectionTitle>
            <Text muted>{t('hotspotsHelp')}</Text>
            <fieldset className="flex flex-wrap gap-x-6 gap-y-2 print:hidden">
              <legend className="mb-1.5 text-sm font-medium">{t('compareWith')}</legend>
              {(['noise', 'traffic'] as const).map((key) => (
                <label key={key} className="flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 accent-primary" checked={shown[key]} onChange={(e) => setShown((s) => ({ ...s, [key]: e.target.checked }))} />
                  {tMap(key)}
                </label>
              ))}
            </fieldset>
            <CityMap
              layers={layers}
              label={t('mapLabel')}
              describe={{
                report: (r) => [r.description],
                noise: (n) => [n.address, tMap('decibels', { value: n.decibels }), tMap('measured', { date: n.measuredAt })],
                traffic: (s) => [tMap('section', { id: s.section }), tMap('occupancy', { value: s.occupancy })],
                cell: (c) => [t('cell', { count: c.count })],
              }}
            />
            {max > 0 && (
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{t('few')}</span>
                {HEAT_COLORS.map((color) => <span key={color} aria-hidden className="h-3 w-6 rounded-sm" style={{ background: color }} />)}
                <span>{t('many', { max })}</span>
              </p>
            )}
            {/* The same information for those who cannot use the map. */}
            <ol className="flex flex-col gap-1 text-sm">
              {data.cells.slice(0, 5).map((c) => (
                <li key={`${c.lat},${c.lng}`} className="flex items-center gap-2">
                  <span aria-hidden className="size-3 shrink-0 rounded-sm" style={{ background: heatColor(c.count, max) }} />
                  {t('cellAt', { count: c.count, lat: c.lat.toFixed(4), lng: c.lng.toFixed(4) })}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </AppShell>
  );
}

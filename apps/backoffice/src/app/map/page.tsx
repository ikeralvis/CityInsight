'use client';

import type { Dataset, DatasetKey, NoiseReading, ReportSummary, TrafficReading } from '@cityinsight/shared';
import { Alert, Button, PageHeader, SectionTitle, Table, TableBody, TableHead, Td, Text, Th } from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from '../app-shell';
import { useSession } from '../session';
import { CityMap } from './city-map';

const REFRESH_MS = 5 * 60_000;
/** Older than this, the data is a stored copy and must not pass for live. */
const STALE_MS = 2 * 60 * 60_000;
const DOTS = { low: 'bg-success', medium: 'bg-[#b45309]', high: 'bg-danger' };

export default function MapPage() {
  const t = useTranslations('map');
  const categoryName = useTranslations('categories');
  const statusName = useTranslations('statuses');
  const format = useFormatter();
  const user = useSession();
  const allowed = !!user && user.role !== 'worker';
  const [shown, setShown] = useState({ reports: true, noise: true, traffic: true });
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [noise, setNoise] = useState<Dataset<NoiseReading> | null>(null);
  const [traffic, setTraffic] = useState<Dataset<TrafficReading> | null>(null);
  const [failed, setFailed] = useState<DatasetKey[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (force: boolean) => {
    setLoading(true);
    const dataset = async <P,>(key: DatasetKey, set: (d: Dataset<P>) => void) => {
      try {
        const res = await fetch(`/api/datasets/${key}${force ? '/import' : ''}`, { method: force ? 'POST' : 'GET' });
        if (!res.ok) throw new Error();
        set((await res.json()) as Dataset<P>);
        setFailed((current) => current.filter((k) => k !== key));
      } catch {
        setFailed((current) => [...current.filter((k) => k !== key), key]);
      }
    };
    await Promise.all([
      fetch('/api/reports').then(async (res) => res.ok && setReports((await res.json()) as ReportSummary[])).catch(() => {}),
      dataset<NoiseReading>('noise', setNoise),
      dataset<TrafficReading>('traffic', setTraffic),
    ]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    void load(false);
    const timer = setInterval(() => load(false), REFRESH_MS);
    return () => clearInterval(timer);
  }, [allowed, load]);

  const open = useMemo(() => reports?.filter((r) => r.status !== 'resolved' && r.status !== 'discarded') ?? null, [reports]);
  const layers = useMemo(
    () => ({ reports: shown.reports ? open : null, noise: shown.noise ? noise : null, traffic: shown.traffic ? traffic : null }),
    [shown, open, noise, traffic],
  );
  const loudest = [...(noise?.features ?? [])].sort((a, b) => b.properties.decibels - a.properties.decibels).slice(0, 8);
  const time = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' });
  const source = noise ?? traffic;

  return (
    <AppShell user={user}>
      <PageHeader
        title={t('heading')}
        description={t('lead')}
        actions={<Button variant="secondary" disabled={loading || !allowed} onClick={() => load(true)}>{loading ? t('loading') : t('refresh')}</Button>}
      />
      {failed.map((key) => <Alert key={key} tone="danger">{t('failed', { layer: t(key) })}</Alert>)}
      {source && Date.now() - Date.parse(source.fetchedAt) > STALE_MS && (
        <Alert tone="warning">{t('stale', { date: time(source.fetchedAt) })}</Alert>
      )}
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="mb-1.5 text-sm font-medium">{t('layers')}</legend>
        {(['reports', 'noise', 'traffic'] as const).map((key) => (
          <label key={key} className="flex min-h-9 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={shown[key]} onChange={(e) => setShown((s) => ({ ...s, [key]: e.target.checked }))} />
            {t(key)}
            {key !== 'reports' && (key === 'noise' ? noise : traffic) && (
              <span className="text-muted">({t('updated', { date: time((key === 'noise' ? noise : traffic)!.fetchedAt) })})</span>
            )}
          </label>
        ))}
      </fieldset>
      <CityMap
        layers={layers}
        label={t('heading')}
        describe={{
          report: (r) => [r.description, `${categoryName(r.categorySlug)} · ${statusName(r.status)}`, ...(r.priority ? [t('priority', { value: r.priority.value })] : []), ...(r.isSimulated ? [t('simulated')] : [])],
          noise: (n) => [n.address, t('decibels', { value: n.decibels }), t('measured', { date: n.measuredAt })],
          traffic: (s) => [t('section', { id: s.section }), t('occupancy', { value: s.occupancy }), t('vehicles', { value: s.vehiclesPerHour }), t('measured', { date: s.measuredAt })],
        }}
      />
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <li className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-full bg-primary" />{t('legendReport')}</li>
        {(['low', 'medium', 'high'] as const).map((level) => (
          <li key={level} className="flex items-center gap-1.5"><span aria-hidden className={`size-3 rounded-full ${DOTS[level]}`} />{t(`legend.${level}`)}</li>
        ))}
      </ul>
      {source && <Text muted>{t('source', { licence: source.licence })}</Text>}

      {loudest.length > 0 && (
        <section aria-labelledby="loudest" className="flex flex-col gap-3">
          <SectionTitle id="loudest">{t('loudest')}</SectionTitle>
          <Table>
            <TableHead><tr><Th>{t('place')}</Th><Th>{t('level')}</Th><Th>{t('time')}</Th></tr></TableHead>
            <TableBody>
              {loudest.map(({ properties: n }) => (
                <tr key={n.name}>
                  <Td>{n.address}</Td>
                  <Td className="tabular-nums">{t('decibels', { value: n.decibels })}</Td>
                  <Td>{n.measuredAt}</Td>
                </tr>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </AppShell>
  );
}

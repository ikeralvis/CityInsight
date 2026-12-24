'use client';

import { DATASET_KEYS, type CameraReading, type Dataset, type DatasetKey, type IncidentReading, type NoiseReading, type ReportSummary, type TrafficReading } from '@cityinsight/shared';
import { Alert, Button, PageHeader, SectionTitle, Table, TableBody, TableHead, Td, Text, Th } from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { AppShell } from '../app-shell';
import { useSession } from '../session';
import { useData } from '../use-data';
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
  const [shown, setShown] = useState({ reports: true, cameras: true, incidents: true, noise: false, traffic: true });
  const reports = useData<ReportSummary[]>(allowed ? '/api/reports' : null, REFRESH_MS).data;
  const source = (key: DatasetKey) => (allowed ? `/api/datasets/${key}` : null);
  const datasets = {
    noise: useData<Dataset<NoiseReading>>(source('noise'), REFRESH_MS),
    traffic: useData<Dataset<TrafficReading>>(source('traffic'), REFRESH_MS),
    cameras: useData<Dataset<CameraReading>>(source('cameras'), REFRESH_MS),
    incidents: useData<Dataset<IncidentReading>>(source('incidents'), REFRESH_MS),
  };
  const noise = datasets.noise.data;
  const traffic = datasets.traffic.data;
  const cameras = datasets.cameras.data;
  const incidents = datasets.incidents.data;
  const [loading, setLoading] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState<DatasetKey[]>([]);
  const failed = DATASET_KEYS.filter((key) => datasets[key].error !== null || refreshFailed.includes(key));

  async function refresh() {
    setLoading(true);
    const wrong: DatasetKey[] = [];
    await Promise.all(
      DATASET_KEYS.map(async (key) => {
        const res = await fetch(`/api/datasets/${key}/import`, { method: 'POST' }).catch(() => null);
        if (res?.ok) datasets[key].setData((await res.json()) as never);
        else wrong.push(key);
      }),
    );
    setRefreshFailed(wrong);
    setLoading(false);
  }

  const open = useMemo(() => reports?.filter((r) => r.status !== 'resolved' && r.status !== 'discarded') ?? null, [reports]);
  const layers = useMemo(
    () => ({
      reports: shown.reports ? open : null,
      noise: shown.noise ? noise : null,
      traffic: shown.traffic ? traffic : null,
      cameras: shown.cameras ? cameras : null,
      incidents: shown.incidents ? incidents : null,
    }),
    [shown, open, noise, traffic, cameras, incidents],
  );
  const loudest = [...(noise?.features ?? [])].sort((a, b) => b.properties.decibels - a.properties.decibels).slice(0, 8);
  const time = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' });
  // Only the two measurement feeds can be a stored copy.
  const old = [noise, traffic].find((d) => d && Date.now() - Date.parse(d.fetchedAt) > STALE_MS);
  const licences = [...new Set([noise, traffic, cameras, incidents].flatMap((d) => (d ? [d.licence] : [])))];

  return (
    <AppShell user={user}>
      <PageHeader
        title={t('heading')}
        description={t('lead')}
        actions={<Button variant="secondary" disabled={loading || !allowed} onClick={refresh}>{loading ? t('loading') : t('refresh')}</Button>}
      />
      {failed.map((key) => <Alert key={key} tone="danger">{t('failed', { layer: t(key) })}</Alert>)}
      {old && <Alert tone="warning">{t('stale', { date: time(old.fetchedAt) })}</Alert>}
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="mb-1.5 text-sm font-medium">{t('layers')}</legend>
        {(['reports', 'cameras', 'incidents', 'noise', 'traffic'] as const).map((key) => (
          <label key={key} className="flex min-h-9 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={shown[key]} onChange={(e) => setShown((s) => ({ ...s, [key]: e.target.checked }))} />
            {t(key)}
            {key !== 'reports' && datasets[key].data && (
              <span className="text-muted">({t('count', { count: datasets[key].data!.features.length })}, {time(datasets[key].data!.fetchedAt)})</span>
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
          camera: (c) => ({ lines: [c.name, ...(c.road ? [c.road] : [])], alt: t('cameraAlt', { name: c.name }), missing: t('noImage') }),
          incident: (i) => [i.type, ...(i.cause ? [i.cause] : []), [i.road, i.town].filter(Boolean).join(', '), t('since', { date: i.startedAt.replace('T', ' ') })],
        }}
      />
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <li className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-full bg-primary" />{t('legendReport')}</li>
        {(['low', 'medium', 'high'] as const).map((level) => (
          <li key={level} className="flex items-center gap-1.5"><span aria-hidden className={`size-3 rounded-full ${DOTS[level]}`} />{t(`legend.${level}`)}</li>
        ))}
      </ul>
      {licences.length > 0 && <Text muted>{t('source', { licence: licences.join('; ') })}</Text>}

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

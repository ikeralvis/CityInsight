'use client';

import type { CameraReading, Dataset, NoiseReading, ReportDetail, ReportSummary } from '@cityinsight/shared';
import { Card, SectionTitle, Text } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { CityMap } from '../../map/city-map';
import { useData } from '../../use-data';

/** Metres between two points; flat-earth is enough within a neighbourhood. */
function metres(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const y = (a.lat - b.lat) * 111_320;
  const x = (a.lng - b.lng) * 111_320 * Math.cos((a.lat * Math.PI) / 180);
  return Math.round(Math.hypot(x, y));
}

function nearest<P>(dataset: Dataset<P> | null, from: ReportDetail['location'], within: number) {
  return (dataset?.features ?? [])
    .flatMap((f) => (f.geometry.type === 'Point' ? [{ ...f.properties, meters: metres(from, { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }) }] : []))
    .filter((p) => p.meters <= within)
    .sort((a, b) => a.meters - b.meters);
}

function CameraShot({ name, src, meters }: { name: string; src: string; meters: number }) {
  const t = useTranslations('report');
  const map = useTranslations('map');
  const [broken, setBroken] = useState(false);
  return (
    <figure className="flex flex-col gap-1">
      {broken ? (
        <p className="flex aspect-[4/3] items-center justify-center rounded-control bg-subtle p-3 text-sm text-muted">{t('noImage')}</p>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- live image hosted by its owner
        <img src={src} alt={map('cameraAlt', { name })} width={400} height={300} loading="lazy" onError={() => setBroken(true)} className="aspect-[4/3] w-full rounded-control object-cover" />
      )}
      <figcaption className="text-xs text-muted">{name}, {t('distance', { meters })}</figcaption>
    </figure>
  );
}

export function LocationCard({ report }: { report: ReportDetail }) {
  const t = useTranslations('report');
  const categoryName = useTranslations('categories');
  const statusName = useTranslations('statuses');
  const all = useData<ReportSummary[]>('/api/reports').data;
  const noise = useData<Dataset<NoiseReading>>('/api/datasets/noise').data;
  const cameras = useData<Dataset<CameraReading>>('/api/datasets/cameras').data;

  const around = useMemo(
    () => (all ?? []).filter((r) => r.id !== report.id && r.status !== 'resolved' && r.status !== 'discarded' && metres(report.location, r.location) <= 200),
    [all, report],
  );
  const layers = useMemo(() => {
    const self = (all ?? []).find((r) => r.id === report.id) ?? report;
    return { reports: [...around, self], noise: null, traffic: null };
  }, [all, around, report]);
  const shots = nearest(cameras, report.location, 2500).slice(0, 3);
  const meter = nearest(noise, report.location, 400)[0];
  const { lat, lng } = report.location;

  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle>{t('where')}</SectionTitle>
      <CityMap
        key={report.id}
        layers={layers}
        center={report.location}
        selected={report.id}
        label={t('where')}
        className="h-80 min-h-80"
        describe={{
          report: (r) => [r.description, `${categoryName(r.categorySlug)} · ${statusName(r.status)}`],
          noise: () => [],
          traffic: () => [],
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="tabular-nums text-muted">{lat.toFixed(5)}, {lng.toFixed(5)}</span>
        <a href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`} target="_blank" rel="noreferrer" className="font-medium text-primary underline">
          {t('openStreet')}
        </a>
      </div>
      <h3 className="font-semibold">{t('nearby')}</h3>
      <ul className="flex flex-col gap-1 text-sm">
        <li>{t('around', { count: around.length })}</li>
        {meter && <li>{t('noiseNear', { value: meter.decibels, place: meter.address })}, {t('distance', { meters: meter.meters })}</li>}
      </ul>
      {shots.length > 0 && (
        <>
          <h3 className="font-semibold">{t('camerasNear')}</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {shots.map((c) => <CameraShot key={c.imageUrl} name={c.name} src={c.imageUrl} meters={c.meters} />)}
          </div>
          <Text muted>{t('cameraCredit')}</Text>
        </>
      )}
    </Card>
  );
}

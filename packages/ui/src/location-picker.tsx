'use client';

import type { CircleMarker, Map as LeafletMap } from 'leaflet';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from './components/button';

export interface Point {
  lat: number;
  lng: number;
}

const BILBAO: [number, number] = [43.263, -2.935];

export function LocationPicker({ value, onChange }: { value: Point | null; onChange: (p: Point) => void }) {
  const t = useTranslations('form');
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<CircleMarker | null>(null);
  const [ready, setReady] = useState(false);
  const [gpsFailed, setGpsFailed] = useState(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let cancelled = false;
    // Leaflet touches `window`, so it is loaded only in the browser.
    void import('leaflet').then((L) => {
      if (cancelled || !container.current) return;
      const instance = L.map(container.current).setView(BILBAO, 13);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(instance);
      instance.on('click', (e) => onChangeRef.current(e.latlng.wrap()));
      marker.current = L.circleMarker(BILBAO, { radius: 10 });
      map.current = instance;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current || !marker.current) return;
    if (value) marker.current.setLatLng(value).addTo(map.current);
    else marker.current.remove();
  }, [ready, value]);

  function useGps() {
    setGpsFailed(false);
    if (!navigator.geolocation) return setGpsFailed(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = { lat: coords.latitude, lng: coords.longitude };
        map.current?.setView(point, 17);
        onChange(point);
      },
      () => setGpsFailed(true),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1.5 text-sm font-medium">{t('location')}</legend>
      <p className="text-sm text-muted">{t('locationHelp')}</p>
      <div ref={container} className="isolate overflow-hidden rounded-card border border-line" style={{ height: 300 }} />
      <p className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={useGps}>{t('useGps')}</Button>
        <Button variant="secondary" size="sm" onClick={() => map.current && onChange(map.current.getCenter().wrap())}>
          {t('useCenter')}
        </Button>
      </p>
      {gpsFailed && <p role="alert" className="text-sm text-danger">{t('gpsError')}</p>}
      <p aria-live="polite" className="text-sm text-muted">
        {value ? t('selected', { lat: value.lat.toFixed(5), lng: value.lng.toFixed(5) }) : t('noPoint')}
      </p>
    </fieldset>
  );
}

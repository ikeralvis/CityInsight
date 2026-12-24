'use client';

import { CELL_LAT, CELL_LNG, type Analytics, type CameraReading, type Dataset, type IncidentReading, type NoiseReading, type ReportSummary, type TrafficReading } from '@cityinsight/shared';
import { cn } from '@cityinsight/ui';
import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { trafficColor } from './colors';
import { cameraIcon, incidentIcon, noiseIcon, reportIcon } from './markers';

export { noiseColor, trafficColor } from './colors';

export interface Layers {
  reports: ReportSummary[] | null;
  noise: Dataset<NoiseReading> | null;
  traffic: Dataset<TrafficReading> | null;
  cameras?: Dataset<CameraReading> | null;
  incidents?: Dataset<IncidentReading> | null;
  /** Heat map cells (HU-22). */
  cells?: Analytics['cells'] | null;
}

/** One hue, light to dark: how many reports a cell holds relative to the fullest. */
export const HEAT_COLORS = ['#86b6ef', '#3987e5', '#1c5cab', '#0d366b'];
export const heatColor = (count: number, max: number) => HEAT_COLORS[Math.min(HEAT_COLORS.length - 1, Math.floor((count / max) * HEAT_COLORS.length))]!;

// Popups get text nodes, never HTML: descriptions are written by anyone.
function popup(lines: string[], image?: { src: string; alt: string; missing: string }) {
  const element = document.createElement('div');
  for (const line of lines) element.appendChild(document.createElement('div')).textContent = line;
  if (image) {
    const img = element.appendChild(document.createElement('img'));
    img.alt = image.alt;
    img.width = 300;
    img.height = 225;
    img.style.marginTop = '8px';
    img.onerror = () => img.replaceWith(image.missing);
    img.src = image.src;
  }
  return element;
}

export function CityMap({
  layers,
  label,
  describe,
  center,
  selected,
  className,
}: {
  layers: Layers;
  label: string;
  /** Starts zoomed on this point instead of the whole city. */
  center?: { lat: number; lng: number };
  /** Report drawn as the one being looked at. */
  selected?: string;
  className?: string;
  describe: {
    report: (r: ReportSummary) => string[];
    noise: (n: NoiseReading) => string[];
    traffic: (t: TrafficReading) => string[];
    cell?: (c: Analytics['cells'][number]) => string[];
    camera?: (c: CameraReading) => { lines: string[]; alt: string; missing: string };
    incident?: (i: IncidentReading) => string[];
  };
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const group = useRef<LayerGroup | null>(null);
  const [leaflet, setLeaflet] = useState<typeof import('leaflet') | null>(null);
  const describeRef = useRef(describe);
  describeRef.current = describe;

  useEffect(() => {
    let cancelled = false;
    void import('leaflet').then((L) => {
      if (cancelled || !container.current) return;
      map.current = L.map(container.current, { preferCanvas: true }).setView(center ? [center.lat, center.lng] : [43.263, -2.935], center ? 17 : 14);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(map.current);
      group.current = L.layerGroup().addTo(map.current);
      setLeaflet(L);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const L = leaflet;
    if (!L || !group.current) return;
    group.current.clearLayers();
    const max = Math.max(...(layers.cells ?? []).map((c) => c.count), 1);
    for (const c of layers.cells ?? []) {
      L.rectangle(
        [[c.lat - CELL_LAT / 2, c.lng - CELL_LNG / 2], [c.lat + CELL_LAT / 2, c.lng + CELL_LNG / 2]],
        { color: '#ffffff', weight: 1, fillColor: heatColor(c.count, max), fillOpacity: 0.75 },
      )
        .bindPopup(() => popup(describeRef.current.cell?.(c) ?? []))
        .addTo(group.current);
    }
    for (const f of layers.traffic?.features ?? []) {
      if (f.geometry.type !== 'Polygon') continue;
      const color = trafficColor(f.properties.occupancy);
      L.polygon(f.geometry.coordinates.map((ring) => ring.map(([lng, lat]) => [lat, lng] as [number, number])), { color, weight: 2, fillOpacity: 0.5 })
        .bindPopup(() => popup(describeRef.current.traffic(f.properties)))
        .addTo(group.current);
    }
    // Markers are focusable and named, so the keyboard reaches them.
    const mark = (lat: number, lng: number, icon: ReturnType<typeof cameraIcon>, title: string) =>
      L.marker([lat, lng], { icon, title, alt: title, riseOnHover: true }).addTo(group.current!);
    for (const f of layers.noise?.features ?? []) {
      if (f.geometry.type !== 'Point') continue;
      const [lng, lat] = f.geometry.coordinates;
      mark(lat, lng, noiseIcon(L, f.properties.decibels), f.properties.address).bindPopup(() => popup(describeRef.current.noise(f.properties)));
    }
    for (const f of layers.cameras?.features ?? []) {
      if (f.geometry.type !== 'Point') continue;
      const [lng, lat] = f.geometry.coordinates;
      mark(lat, lng, cameraIcon(L), f.properties.name).bindPopup(
        () => {
          const c = describeRef.current.camera!(f.properties);
          return popup(c.lines, { src: f.properties.imageUrl, alt: c.alt, missing: c.missing });
        },
        { minWidth: 300 },
      );
    }
    for (const f of layers.incidents?.features ?? []) {
      if (f.geometry.type !== 'Point') continue;
      const [lng, lat] = f.geometry.coordinates;
      mark(lat, lng, incidentIcon(L), f.properties.type).bindPopup(() => popup(describeRef.current.incident!(f.properties)));
    }
    for (const r of layers.reports ?? []) {
      const marker = mark(r.location.lat, r.location.lng, reportIcon(L, r.categorySlug, r.id === selected), r.description);
      marker.bindPopup(() => popup(describeRef.current.report(r)));
      if (r.id === selected) marker.setZIndexOffset(1000);
    }
  }, [leaflet, layers, selected]);

  return <div ref={container} role="region" aria-label={label} className={cn('isolate h-[65vh] min-h-96 overflow-hidden rounded-card border border-line', className)} />;
}

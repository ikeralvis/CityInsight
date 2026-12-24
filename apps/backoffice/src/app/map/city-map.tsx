'use client';

import { CELL_LAT, CELL_LNG, type Analytics, type Dataset, type NoiseReading, type ReportSummary, type TrafficReading } from '@cityinsight/shared';
import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import { useEffect, useRef, useState } from 'react';

export interface Layers {
  reports: ReportSummary[] | null;
  noise: Dataset<NoiseReading> | null;
  traffic: Dataset<TrafficReading> | null;
  /** Heat map cells (HU-22). */
  cells?: Analytics['cells'] | null;
}

/** One hue, light to dark: how many reports a cell holds relative to the fullest. */
export const HEAT_COLORS = ['#86b6ef', '#3987e5', '#1c5cab', '#0d366b'];
export const heatColor = (count: number, max: number) => HEAT_COLORS[Math.min(HEAT_COLORS.length - 1, Math.floor((count / max) * HEAT_COLORS.length))]!;

/** Same thresholds as the legend. */
export const noiseColor = (db: number) => (db >= 65 ? '#b42318' : db >= 55 ? '#b45309' : '#15603a');
export const trafficColor = (occupancy: number) => (occupancy >= 20 ? '#b42318' : occupancy >= 8 ? '#b45309' : '#15603a');

// Popups get text nodes, never HTML: descriptions are written by anyone.
function popup(lines: string[]) {
  const element = document.createElement('div');
  for (const line of lines) element.appendChild(document.createElement('div')).textContent = line;
  return element;
}

export function CityMap({
  layers,
  label,
  describe,
}: {
  layers: Layers;
  label: string;
  describe: {
    report: (r: ReportSummary) => string[];
    noise: (n: NoiseReading) => string[];
    traffic: (t: TrafficReading) => string[];
    cell?: (c: Analytics['cells'][number]) => string[];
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
      map.current = L.map(container.current, { preferCanvas: true }).setView([43.263, -2.935], 14);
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
    for (const f of layers.noise?.features ?? []) {
      if (f.geometry.type !== 'Point') continue;
      const [lng, lat] = f.geometry.coordinates;
      L.circle([lat, lng], { radius: 60, color: noiseColor(f.properties.decibels), weight: 2, fillOpacity: 0.25 })
        .bindPopup(() => popup(describeRef.current.noise(f.properties)))
        .addTo(group.current);
    }
    // The canvas cannot use CSS classes, so read the municipality colour.
    const brand = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim();
    for (const r of layers.reports ?? []) {
      L.circleMarker([r.location.lat, r.location.lng], { radius: 7, color: '#ffffff', weight: 2, fillColor: brand, fillOpacity: 1 })
        .bindPopup(() => popup(describeRef.current.report(r)))
        .addTo(group.current);
    }
  }, [leaflet, layers]);

  return <div ref={container} role="region" aria-label={label} className="isolate h-[65vh] min-h-96 overflow-hidden rounded-card border border-line" />;
}

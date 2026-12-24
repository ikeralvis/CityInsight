// Map markers. Each kind has its own shape and glyph, so colour is never the only clue.
import { CATEGORY_PATHS } from '@cityinsight/ui';
import type { DivIcon } from 'leaflet';
import { noiseColor } from './colors';

type Leaflet = typeof import('leaflet');

const CAMERA = 'M3 8h3l2-3h8l2 3h3v11H3zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z';
const WARNING = 'M12 4l9 16H3zM12 10v4m0 3v.01';

const glyph = (path: string, size = 16) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;

// The HTML is fixed text and numbers: nothing written by a user goes in.
const icon = (L: Leaflet, html: string, width: number, height: number, anchorY = height / 2): DivIcon =>
  L.divIcon({ html, className: 'map-marker', iconSize: [width, height], iconAnchor: [width / 2, anchorY], popupAnchor: [0, -anchorY] });

export const reportIcon = (L: Leaflet, category: string, selected = false) =>
  icon(L, `<span class="pin${selected ? ' pin-selected' : ''}"><span>${glyph(CATEGORY_PATHS[category] ?? CATEGORY_PATHS.other!)}</span></span>`, selected ? 40 : 32, selected ? 46 : 38, selected ? 46 : 38);

export const cameraIcon = (L: Leaflet) => icon(L, `<span class="chip chip-camera">${glyph(CAMERA)}</span>`, 28, 28);

export const incidentIcon = (L: Leaflet) => icon(L, `<span class="chip chip-incident">${glyph(WARNING)}</span>`, 30, 30);

export const noiseIcon = (L: Leaflet, decibels: number) =>
  icon(L, `<span class="chip chip-noise" style="background:${noiseColor(decibels)}">${Math.round(decibels)}</span>`, 30, 30);

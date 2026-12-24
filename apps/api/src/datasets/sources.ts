// Bilbao open data (CC BY 3.0 ES): ISO-8859-1, local time.
// Open Data Euskadi (CC BY 4.0): UTF-8.
import type { CameraReading, DatasetKey, GeoFeature, IncidentReading, NoiseReading, TrafficReading } from '@cityinsight/shared';

const BASE = 'https://www.bilbao.eus/aytoonline';
const NOISE_LOCATIONS = `${BASE}/jsp/opendata/movilidad/od_sonometro_ubicacion.jsp?idioma=c&formato=geojson`;
const NOISE_MEASUREMENTS = `${BASE}/jsp/opendata/movilidad/od_sonometro_mediciones.jsp?idioma=c&formato=json`;
const TRAFFIC = `${BASE}/srvDatasetTrafico?formato=geojson`;

const EUSKADI = 'https://api.euskadi.eus/traffic/v1.0';
const BILBAO_LICENCE = 'CC BY 3.0 ES · Ayuntamiento de Bilbao';
const EUSKADI_LICENCE = 'CC BY 4.0 · Open Data Euskadi';

export type Download = (url: string) => Promise<unknown>;

export const download: Download = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  const charset = url.startsWith(EUSKADI) ? 'utf-8' : 'latin1';
  return JSON.parse(new TextDecoder(charset).decode(await res.arrayBuffer()));
};

interface Collection<P> {
  features: { geometry: GeoFeature<P>['geometry']; properties: P }[];
}

interface Measurement {
  nombre_dispositivo: string;
  decibelios: string;
  fecha_medicion: string;
}

const HOUR_MS = 60 * 60 * 1000;
// Only used for differences between readings of one feed, so the time zone does not matter.
const time = (local: string) => Date.parse(`${local.replace(' ', 'T')}Z`);

/** One point per sound meter: the mean of the hour up to its latest reading. */
export function parseNoise(
  locations: Collection<{ name: string; address: string }>,
  measurements: Measurement[],
): GeoFeature<NoiseReading>[] {
  const latest = new Map<string, string>();
  for (const m of measurements) {
    if (m.fecha_medicion > (latest.get(m.nombre_dispositivo) ?? '')) latest.set(m.nombre_dispositivo, m.fecha_medicion);
  }
  const sums = new Map<string, { total: number; count: number }>();
  for (const m of measurements) {
    const value = Number(m.decibelios);
    if (!Number.isFinite(value) || time(latest.get(m.nombre_dispositivo)!) - time(m.fecha_medicion) > HOUR_MS) continue;
    const sum = sums.get(m.nombre_dispositivo) ?? { total: 0, count: 0 };
    sums.set(m.nombre_dispositivo, { total: sum.total + value, count: sum.count + 1 });
  }
  return locations.features.flatMap(({ geometry, properties }) => {
    const sum = sums.get(properties.name);
    if (!sum) return [];
    return [{
      type: 'Feature' as const,
      geometry,
      properties: {
        name: properties.name,
        address: properties.address.replace(/\s+/g, ' ').trim(),
        decibels: Math.round((sum.total / sum.count) * 10) / 10,
        measuredAt: latest.get(properties.name)!.slice(0, 16),
      },
    }];
  });
}

export function parseTraffic(
  collection: Collection<{ CodigoSeccion: string; Ocupacion: string; Intensidad: string; Velocidad: string; FechaHora: string }>,
): GeoFeature<TrafficReading>[] {
  return collection.features.map(({ geometry, properties: p }) => ({
    type: 'Feature',
    geometry,
    properties: {
      section: p.CodigoSeccion,
      occupancy: Number(p.Ocupacion),
      vehiclesPerHour: Number(p.Intensidad),
      speed: Number(p.Velocidad),
      measuredAt: p.FechaHora.slice(0, 16),
    },
  }));
}

/** Greater Bilbao. */
const inArea = (lat: number, lng: number) => lat > 43.2 && lat < 43.36 && lng > -3.08 && lng < -2.82;

/** Some publishers send UTM zone 30N metres instead of degrees. */
export function toLatLng(y: number, x: number): [lat: number, lng: number] {
  if (Math.abs(y) <= 90) return [y, x];
  const a = 6378137;
  const e2 = 0.00669438;
  const k0 = 0.9996;
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const mu = y / k0 / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64));
  const phi = mu + ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 ** 2) / 16) * Math.sin(4 * mu) + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu);
  const ep2 = e2 / (1 - e2);
  const c = ep2 * Math.cos(phi) ** 2;
  const t = Math.tan(phi) ** 2;
  const n = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
  const r = (a * (1 - e2)) / (1 - e2 * Math.sin(phi) ** 2) ** 1.5;
  const d = (x - 500000) / (n * k0);
  const lat = phi - ((n * Math.tan(phi)) / r) * (d ** 2 / 2 - ((5 + 3 * t + 10 * c - 4 * c ** 2 - 9 * ep2) * d ** 4) / 24);
  const lng = (d - ((1 + 2 * t + c) * d ** 3) / 6) / Math.cos(phi);
  return [(lat * 180) / Math.PI, -3 + (lng * 180) / Math.PI];
}

interface EuskadiCamera {
  sourceId: string;
  cameraName: string;
  urlImage?: string;
  latitude: string;
  longitude: string;
  road?: string;
}

/**
 * Only the cameras of the Diputación de Bizkaia: on 2026-12-24 the image links
 * of Bilbao and the Basque Government answered 404.
 */
export function parseCameras(cameras: EuskadiCamera[]): GeoFeature<CameraReading>[] {
  return cameras.flatMap((c) => {
    if (c.sourceId !== '2' || !c.urlImage) return [];
    const [lat, lng] = toLatLng(Number(c.latitude), Number(c.longitude));
    if (!inArea(lat, lng)) return [];
    // The feed still says .com, which redirects to .eus.
    const imageUrl = c.urlImage.replace(/^http:/, 'https:').replace('//www.bizkaimove.com/', '//www.bizkaimove.eus/');
    return [{ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [lng, lat] as [number, number] }, properties: { name: c.cameraName, road: c.road ?? null, imageUrl } }];
  });
}

interface EuskadiIncident {
  incidenceType: string;
  cause?: string;
  road?: string;
  cityTown?: string;
  startDate: string;
  latitude?: string;
  longitude?: string;
}

export function parseIncidents(incidents: EuskadiIncident[]): GeoFeature<IncidentReading>[] {
  return incidents.flatMap((i) => {
    const [lat, lng] = toLatLng(Number(i.latitude), Number(i.longitude));
    if (!inArea(lat, lng)) return [];
    return [{
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [lng, lat] as [number, number] },
      properties: { type: i.incidenceType, cause: i.cause ?? null, road: i.road ?? null, town: i.cityTown ?? null, startedAt: i.startDate.slice(0, 16) },
    }];
  });
}

async function pages<T>(get: Download, path: string, field: string): Promise<T[]> {
  const page = async (n: number) => (await get(`${EUSKADI}/${path}?_page=${n}`)) as { totalPages: number } & Record<string, unknown>;
  const first = await page(1);
  // A guard against a runaway feed: 60 pages is 1,200 rows.
  const rest = await Promise.all(Array.from({ length: Math.min(first.totalPages, 60) - 1 }, (_, i) => page(i + 2)));
  return [first, ...rest].flatMap((p) => p[field] as T[]);
}

interface Source {
  url: string;
  licence: string;
  maxAgeMs: number;
  /** True when "nothing" is a valid answer. */
  allowEmpty?: boolean;
  read: (get: Download) => Promise<GeoFeature<unknown>[]>;
}

export const SOURCES: Record<DatasetKey, Source> = {
  noise: {
    url: NOISE_MEASUREMENTS,
    licence: BILBAO_LICENCE,
    // The measurements file weighs about 20 MB.
    maxAgeMs: 30 * 60 * 1000,
    read: async (get) => {
      const [locations, measurements] = await Promise.all([get(NOISE_LOCATIONS), get(NOISE_MEASUREMENTS)]);
      return parseNoise(locations as Parameters<typeof parseNoise>[0], measurements as Measurement[]);
    },
  },
  traffic: {
    url: TRAFFIC,
    licence: BILBAO_LICENCE,
    maxAgeMs: 5 * 60 * 1000,
    read: async (get) => parseTraffic((await get(TRAFFIC)) as Parameters<typeof parseTraffic>[0]),
  },
  cameras: {
    url: `${EUSKADI}/cameras`,
    licence: EUSKADI_LICENCE,
    maxAgeMs: 24 * HOUR_MS,
    read: async (get) => parseCameras(await pages<EuskadiCamera>(get, 'cameras', 'cameras')),
  },
  incidents: {
    url: `${EUSKADI}/incidences`,
    licence: EUSKADI_LICENCE,
    maxAgeMs: 10 * 60 * 1000,
    allowEmpty: true,
    read: async (get) => {
      // en-CA gives year-month-day.
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date()).replaceAll('-', '/');
      return parseIncidents(await pages<EuskadiIncident>(get, `incidences/byDate/${today}`, 'incidences'));
    },
  },
};

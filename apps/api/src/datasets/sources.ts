// Bilbao open data (CC BY 3.0 ES). Both feeds are ISO-8859-1 and use local time.
import type { DatasetKey, GeoFeature, NoiseReading, TrafficReading } from '@cityinsight/shared';

const BASE = 'https://www.bilbao.eus/aytoonline';
const NOISE_LOCATIONS = `${BASE}/jsp/opendata/movilidad/od_sonometro_ubicacion.jsp?idioma=c&formato=geojson`;
const NOISE_MEASUREMENTS = `${BASE}/jsp/opendata/movilidad/od_sonometro_mediciones.jsp?idioma=c&formato=json`;
const TRAFFIC = `${BASE}/srvDatasetTrafico?formato=geojson`;

export const LICENCE = 'CC BY 3.0 ES · Ayuntamiento de Bilbao';

export type Download = (url: string) => Promise<unknown>;

export const download: Download = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return JSON.parse(new TextDecoder('latin1').decode(await res.arrayBuffer()));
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

export const SOURCES: Record<DatasetKey, { url: string; maxAgeMs: number; read: (get: Download) => Promise<GeoFeature<unknown>[]> }> = {
  noise: {
    url: NOISE_MEASUREMENTS,
    // The measurements file weighs about 20 MB.
    maxAgeMs: 30 * 60 * 1000,
    read: async (get) => {
      const [locations, measurements] = await Promise.all([get(NOISE_LOCATIONS), get(NOISE_MEASUREMENTS)]);
      return parseNoise(locations as Parameters<typeof parseNoise>[0], measurements as Measurement[]);
    },
  },
  traffic: {
    url: TRAFFIC,
    maxAgeMs: 5 * 60 * 1000,
    read: async (get) => parseTraffic((await get(TRAFFIC)) as Parameters<typeof parseTraffic>[0]),
  },
};

import { z } from 'zod';

export const DESCRIPTION_MAX_LENGTH = 2000;

/** Contract of POST /api/public/reports, shared by the form and the API. */
export const createReportSchema = z.object({
  categoryId: z.number().int().positive(),
  description: z.string().trim().min(1).max(DESCRIPTION_MAX_LENGTH),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  email: z.string().trim().toLowerCase().pipe(z.email()).optional(),
});

export const URGENCIES = ['low', 'medium', 'high'] as const;
export type Urgency = (typeof URGENCIES)[number];

/** Staff report (HU-04): no contact email, two extra fields. */
export const createWorkerReportSchema = createReportSchema.omit({ email: true }).extend({
  observedUrgency: z.enum(URGENCIES),
  actionTaken: z.string().trim().max(DESCRIPTION_MAX_LENGTH).optional(),
});

export type CreateWorkerReport = z.infer<typeof createWorkerReportSchema>;

export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const PASSWORD_MIN_LENGTH = 10;

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(['worker', 'manager']),
});

export type CreateUser = z.infer<typeof createUserSchema>;

export const setPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});

export interface UserSummary {
  id: string;
  email: string;
  role: 'worker' | 'manager' | 'admin';
  active: boolean;
}

export type CreateReport = z.infer<typeof createReportSchema>;

export interface Category {
  id: number;
  slug: string;
}

export interface CreatedReport {
  id: string;
  status: 'received';
}

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(200),
});

export type Role = 'worker' | 'manager' | 'admin';

export interface SessionUser {
  id: string;
  email: string;
  role: Role;
}

export const REPORT_STATUSES = ['received', 'in_review', 'accepted', 'resolved', 'discarded'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Query of GET /api/reports. Dates are inclusive, in Spanish local time. */
export const reportFiltersSchema = z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  status: z.enum(REPORT_STATUSES).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});

export type ReportFilters = z.infer<typeof reportFiltersSchema>;

export interface ReportSummary {
  id: string;
  createdAt: string;
  categorySlug: string;
  description: string;
  status: ReportStatus;
  location: { lat: number; lng: number };
  isSimulated: boolean;
  hasPhoto: boolean;
  fromWorker: boolean;
  observedUrgency: Urgency | null;
  actionTaken: string | null;
}

/** An alert is raised when this many open reports of a category arrive in the window (RF-13). */
export const ALERT_THRESHOLD = 3;
export const ALERT_WINDOW_DAYS = 30;

export interface CategoryAlert {
  categoryId: number;
  categorySlug: string;
  count: number;
  simulated: number;
  latestAt: string;
}

export interface DashboardSummary {
  open: number;
  newLast7Days: number;
  simulatedOpen: number;
  alerts: CategoryAlert[];
}

export const DATASET_KEYS = ['noise', 'traffic'] as const;
export type DatasetKey = (typeof DATASET_KEYS)[number];

export interface GeoFeature<P> {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] } | { type: 'Polygon'; coordinates: [number, number][][] };
  properties: P;
}

export interface NoiseReading {
  name: string;
  address: string;
  decibels: number;
  measuredAt: string;
}

export interface TrafficReading {
  section: string;
  /** Percentage of time the sensor is occupied. */
  occupancy: number;
  vehiclesPerHour: number;
  speed: number;
  measuredAt: string;
}

export interface Dataset<P = NoiseReading | TrafficReading> {
  key: DatasetKey;
  sourceUrl: string;
  licence: string;
  fetchedAt: string;
  features: GeoFeature<P>[];
}

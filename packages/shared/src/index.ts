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

export const PASSWORD_MIN_LENGTH = 12;

// Length and a blocklist rather than "one capital, one symbol" rules (NIST SP 800-63B).
const COMMON_PASSWORD_PARTS = ['password', 'contraseña', 'contrasena', '123456', '654321', 'qwerty', 'asdfgh', 'abcdef', 'iloveyou', 'bienvenido', 'cityinsight', 'bilbao', 'athletic', 'ayuntamiento'];

/** True for a password that is long enough and still easy to guess. */
export function isWeakPassword(password: string) {
  const value = password.toLowerCase();
  // What is left after removing the obvious words, digits and symbols.
  const rest = COMMON_PASSWORD_PARTS.reduce((text, part) => text.replaceAll(part, ''), value).replace(/[^a-zñáéíóú]/g, '');
  return new Set(value).size < 5 || (COMMON_PASSWORD_PARTS.some((part) => value.includes(part)) && rest.length < 6);
}

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  role: z.enum(['worker', 'manager']),
});

export type CreateUser = z.infer<typeof createUserSchema>;

export const setPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH)
    .max(200)
    .refine((value) => !isWeakPassword(value)),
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
  sort: z.enum(['date', 'priority']).optional(),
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
  /** Null once the report is resolved or discarded. */
  priority: Priority | null;
}

/** "Similar" for the priority rule (RF-08): same category, this close and this recent. */
export const SIMILAR_METERS = 200;
export const SIMILAR_DAYS = 30;
export const PRIORITY_MAX = 999;

export interface Priority {
  /** What applies: the manual value if set, else weight × similar. */
  value: number;
  weight: number;
  similar: number;
  manual: boolean;
}

/** null removes the manual value (HU-10). */
export const prioritySchema = z.object({ value: z.number().int().min(1).max(PRIORITY_MAX).nullable() });

/** An alert is raised when this many open reports of a category arrive in the window (RF-13). */
export const ALERT_THRESHOLD = 3;
export const ALERT_WINDOW_DAYS = 30;

/** Allowed changes of a report (HU-11). Resolved and discarded are final. */
export const REPORT_TRANSITIONS: Record<ReportStatus, readonly ReportStatus[]> = {
  received: ['in_review'],
  in_review: ['accepted', 'discarded'],
  accepted: ['resolved', 'discarded'],
  resolved: [],
  discarded: [],
};

export const reportStatusSchema = z.object({ status: z.enum(REPORT_STATUSES) });

export interface StatusChange {
  from: ReportStatus;
  to: ReportStatus;
  at: string;
  /** Email of who did it; null if the account no longer exists. */
  by: string | null;
}

export interface ReportDetail extends ReportSummary {
  history: StatusChange[];
  publication: Publication | null;
  /** The other reports counted in its priority. */
  similarReports: Pick<ReportSummary, 'id' | 'description' | 'status' | 'createdAt'>[];
}

/** Only reports someone has looked at can be published; discarded ones never show (ADR 0012). */
export const PUBLISHABLE_STATUSES: readonly ReportStatus[] = ['in_review', 'accepted', 'resolved'];

/** What staff write for the public. Nothing from the citizen is copied into it. */
export const publicationSchema = z.object({
  zone: z.string().trim().min(1).max(80),
  note: z.string().trim().min(1).max(500),
});

export type PublicationInput = z.infer<typeof publicationSchema>;

export interface Publication extends PublicationInput {
  publishedAt: string;
}

/** One entry of GET /api/public/actions: everything the public learns about a report. */
export interface PublicAction extends Publication {
  categorySlug: string;
  status: ReportStatus;
  isSimulated: boolean;
}

export const ALERT_STATUSES = ['new', 'acknowledged', 'in_action', 'closed'] as const;
export type AlertStatus = (typeof ALERT_STATUSES)[number];

export const ALERT_TRANSITIONS: Record<AlertStatus, readonly AlertStatus[]> = {
  new: ['acknowledged', 'in_action', 'closed'],
  acknowledged: ['in_action', 'closed'],
  in_action: ['closed'],
  closed: [],
};

export const alertStatusSchema = z.object({ status: z.enum(['acknowledged', 'in_action', 'closed']) });

export interface CategoryAlert {
  categoryId: number;
  categorySlug: string;
  status: AlertStatus;
  /** Open reports since the alert was last closed, within the window. */
  count: number;
  simulated: number;
  latestAt: string | null;
}

export const KPI_KEYS = ['open', 'newLast7Days', 'unreviewed', 'alerts'] as const;
export type KpiKey = (typeof KPI_KEYS)[number];
export type KpiState = 'normal' | 'warning' | 'critical';

/** A report still "received" after this many days counts as unreviewed. */
export const UNREVIEWED_AFTER_DAYS = 7;

/** Values from which each indicator needs attention. A first proposal, to be tuned with real use. */
export const KPI_THRESHOLDS: Record<KpiKey, { warning: number; critical: number }> = {
  open: { warning: 20, critical: 40 },
  newLast7Days: { warning: 10, critical: 25 },
  unreviewed: { warning: 1, critical: 5 },
  alerts: { warning: 1, critical: 3 },
};

export function kpiState(key: KpiKey, value: number): KpiState {
  const { warning, critical } = KPI_THRESHOLDS[key];
  return value >= critical ? 'critical' : value >= warning ? 'warning' : 'normal';
}

export interface Kpi {
  key: KpiKey;
  value: number;
  state: KpiState;
}

export interface DashboardSummary {
  kpis: Kpi[];
  simulatedOpen: number;
  alerts: CategoryAlert[];
}

export const DATASET_KEYS = ['noise', 'traffic', 'cameras', 'incidents'] as const;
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

export interface CameraReading {
  name: string;
  road: string | null;
  /** Still image published by the owner; it is never copied or stored here. */
  imageUrl: string;
}

export interface IncidentReading {
  type: string;
  cause: string | null;
  road: string | null;
  town: string | null;
  startedAt: string;
}

export interface Dataset<P = NoiseReading | TrafficReading | CameraReading | IncidentReading> {
  key: DatasetKey;
  sourceUrl: string;
  licence: string;
  fetchedAt: string;
  features: GeoFeature<P>[];
}

/** Citizen access by mailed link (HU-15). */
export const CITIZEN_COOKIE = 'cityinsight_citizen';
export const accessRequestSchema = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) });
export const accessTokenSchema = z.object({ token: z.string().min(20).max(100) });

export interface CitizenReport {
  id: string;
  categorySlug: string;
  status: ReportStatus;
  description: string;
  createdAt: string;
  /** What the city hall published about it, if anything. */
  note: string | null;
  history: { status: ReportStatus; at: string }[];
}

export interface CitizenArea {
  email: string;
  reports: CitizenReport[];
}

/** Analytics (HU-19 to HU-23). */
export const ANALYTICS_WEEKS = [4, 12, 26, 52] as const;
export const STALLED_LIMIT = 10;
/** Size of a heat map cell in degrees: about 200 m around latitude 43. */
export const CELL_LAT = 0.0018;
export const CELL_LNG = 0.00247;

export const analyticsFiltersSchema = z.object({
  weeks: z.coerce.number().int().min(1).max(104).default(12),
  categoryId: z.coerce.number().int().positive().optional(),
});
export type AnalyticsFilters = z.infer<typeof analyticsFiltersSchema>;

export interface PeriodTotals {
  received: number;
  resolved: number;
  /** Medians; null when nothing happened in the period. */
  daysToReview: number | null;
  daysToResolve: number | null;
}

export interface Analytics {
  current: PeriodTotals;
  /** The period of the same length just before. */
  previous: PeriodTotals;
  weekly: { start: string; received: number; resolved: number }[];
  byCategory: { categorySlug: string; count: number; previous: number }[];
  /** Current status of the reports received in the period. */
  byStatus: { status: ReportStatus; count: number }[];
  /** Open reports that have gone longest without a change. */
  stalled: { id: string; description: string; categorySlug: string; status: ReportStatus; idleDays: number }[];
  cells: { lat: number; lng: number; count: number }[];
  /** How many of the period's reports are simulated. */
  simulated: number;
}

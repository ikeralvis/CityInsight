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
});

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
}

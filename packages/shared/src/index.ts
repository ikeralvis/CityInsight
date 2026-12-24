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

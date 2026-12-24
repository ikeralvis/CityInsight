import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PHOTO_MAX_BYTES } from '@cityinsight/shared';

/** Kept in memory: it is re-encoded before anything is written to disk. */
export const PhotoUpload = FileInterceptor('photo', {
  limits: { fileSize: PHOTO_MAX_BYTES, files: 1, fields: 1, fieldSize: 16 * 1024 },
});

interface Schema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[] }[] } };
}

/** Accepts plain JSON, or multipart with the JSON in a `data` field next to the photo. */
export function parseReport<T>(schema: Schema<T>, body: unknown): T {
  let value = body;
  const data = (body as { data?: unknown } | undefined)?.data;
  if (typeof data === 'string') {
    try {
      value = JSON.parse(data);
    } catch {
      throw new BadRequestException({ fields: ['body'] });
    }
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? 'body')))];
    throw new BadRequestException({ fields });
  }
  return parsed.data;
}

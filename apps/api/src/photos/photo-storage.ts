import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const ACCEPTED = new Set(['jpeg', 'png', 'webp']);
const MAX_SIDE = 2000;
/** A small file can declare a huge image and exhaust memory when decoded. Above any phone photo. */
const MAX_PIXELS = 50_000_000;

/**
 * Local disk for now. Moving to object storage (e.g. for Cloud Run) only changes this class.
 */
@Injectable()
export class PhotoStorage {
  private readonly directory = process.env.PHOTOS_DIR ?? 'data/photos';

  /** Re-encodes the image, which drops EXIF (location, camera) and anything that is not pixels. */
  async save(input: Buffer): Promise<string> {
    let output: Buffer;
    try {
      const image = sharp(input, { limitInputPixels: MAX_PIXELS });
      const { format } = await image.metadata();
      if (!format || !ACCEPTED.has(format)) throw new Error('format');
      output = await image
        .rotate() // apply the EXIF orientation before it is discarded
        .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 82 })
        .toBuffer();
    } catch {
      throw new BadRequestException({ fields: ['photo'] });
    }
    const key = `${randomUUID()}.jpg`;
    await mkdir(this.directory, { recursive: true });
    await writeFile(join(this.directory, key), output);
    return key;
  }

  read(key: string) {
    return readFile(join(this.directory, key));
  }
}

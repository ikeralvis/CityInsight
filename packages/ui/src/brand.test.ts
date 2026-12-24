import { describe, expect, it } from 'vitest';
import { BRAND_PRESETS, brandColor, DEFAULT_BRAND } from './brand';

describe('brandColor', () => {
  it('accepts every preset', () => {
    for (const { color } of BRAND_PRESETS) expect(brandColor(color)).toBe(color);
  });

  it('falls back when missing, malformed or too light for white text', () => {
    for (const value of [undefined, '', 'blue', '#fff', '#ffd400']) expect(brandColor(value)).toBe(DEFAULT_BRAND);
  });
});

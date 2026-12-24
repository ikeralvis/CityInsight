/** Each municipality sets one colour; everything else in the theme derives from it. */
export const DEFAULT_BRAND = '#1d4f91';

export const BRAND_PRESETS = [
  { name: 'Azul institucional', color: DEFAULT_BRAND },
  { name: 'Verde', color: '#1b6b4a' },
  { name: 'Granate', color: '#8a1f3d' },
  { name: 'Grafito', color: '#2f3640' },
] as const;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of a `#rrggbb` colour against white. */
export function contrastWithWhite(hex: string): number {
  return 1.05 / (luminance(hex) + 0.05);
}

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

/** The configured colour if white text stays readable on it (WCAG AA), else the default. */
export function brandColor(configured: string | undefined): string {
  return configured && isHexColor(configured) && contrastWithWhite(configured) >= 4.5 ? configured : DEFAULT_BRAND;
}

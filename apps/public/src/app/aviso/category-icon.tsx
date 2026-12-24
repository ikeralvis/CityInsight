// Simple line icons, one per category slug.
const PATHS: Record<string, string> = {
  safety: 'M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3zm0 6v4m0 3v.01',
  accessibility: 'M12 5a1 1 0 100-2 1 1 0 000 2zM5 8l7 1 7-1M12 9v5m0 0l-4 7m4-7l4 7',
  streets: 'M8 3L4 21m12-18l4 18M12 4v3m0 4v3m0 4v3',
  lighting: 'M9 18h6m-5 3h4M12 3a6 6 0 00-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.800 1-2.500A6 6 0 0012 3z',
  cleaning: 'M4 7h16M9 7V4h6v3m-9 0l1 13h10l1-13M10 11v5m4-5v5',
  noise: 'M4 9v6h4l5 4V5L8 9H4zm12 0a4 4 0 010 6m3-9a8 8 0 010 12',
  traffic: 'M5 17v2m14-2v2M3 17v-5l2-6h14l2 6v5H3zm0-5h18M7 14.500h.01M17 14.500h.01',
  green_areas: 'M12 21v-6m0 0a6 6 0 01-4-10.500A4.500 4.500 0 0116 4.500 6 6 0 0112 15z',
  other: 'M5 12h.01M12 12h.01M19 12h.01',
};

export function CategoryIcon({ slug }: { slug: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[slug] ?? PATHS.other} />
    </svg>
  );
}

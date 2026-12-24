import { CATEGORY_PATHS as PATHS } from '@cityinsight/ui';

export function CategoryIcon({ slug }: { slug: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[slug] ?? PATHS.other} />
    </svg>
  );
}

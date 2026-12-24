import type { ReactNode } from 'react';
import { cn } from '../cn';

/** One placeholder block. Style in theme.css (`.skeleton-block`). */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('skeleton-block block rounded-control', className)} />;
}

/** Announces the wait once; the blocks themselves are hidden from screen readers. */
export function Loading({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div aria-busy="true" className={cn('flex flex-col gap-4', className)}>
      <span role="status" className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-9" />)}
    </div>
  );
}

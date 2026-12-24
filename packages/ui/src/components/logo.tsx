import { cn } from '../cn';

/** Three reports that add up to one alert: the rule the product is built on. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={cn('size-8 shrink-0', className)}>
      <rect width="32" height="32" rx="7" fill="var(--brand, #1d4f91)" />
      <circle cx="8" cy="23" r="3" fill="#fff" />
      <circle cx="14" cy="17.5" r="3.5" fill="#fff" />
      <circle cx="21.5" cy="11" r="5.5" fill="#ffc94d" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span translate="no" className={cn('inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight', className)}>
      <LogoMark />
      CityInsight
    </span>
  );
}

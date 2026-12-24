import type { ReactNode } from 'react';
import { cn } from '../cn';
import type { Tone } from './badge';

const TONES: Record<Tone, string> = {
  neutral: 'border-line bg-subtle text-ink',
  info: 'border-primary/25 bg-primary-soft text-ink',
  success: 'border-success/25 bg-success-soft text-success',
  warning: 'border-warning/25 bg-warning-soft text-warning',
  danger: 'border-danger/25 bg-danger-soft text-danger',
};

/** `danger` is announced at once; the rest politely. */
export function Alert({ tone = 'info', title, children, className }: { tone?: Tone; title?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cn('rounded-card border px-4 py-3 text-sm', TONES[tone], className)}>
      {title && <p className="font-semibold">{title}</p>}
      {children}
    </div>
  );
}

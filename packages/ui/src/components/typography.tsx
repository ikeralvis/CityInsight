import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../cn';

/** The single h1 of a screen, with an optional lead and actions. */
export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('text-lg font-semibold tracking-tight', className)} {...props} />;
}

export function Text({ muted, className, ...props }: ComponentProps<'p'> & { muted?: boolean }) {
  return <p className={cn('text-sm leading-6', muted && 'text-muted', className)} {...props} />;
}

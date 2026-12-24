import type { ComponentProps } from 'react';
import { cn } from '../cn';

/** Scrolls sideways on narrow screens instead of squashing columns. */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    // Focusable, so the hidden columns can be reached with the keyboard.
    <div tabIndex={0} className="overflow-x-auto rounded-card border border-line bg-surface focus-visible:outline-2 focus-visible:outline-primary">
      <table className={cn('w-full min-w-[640px] border-collapse text-left text-sm', className)} {...props} />
    </div>
  );
}

export function TableHead({ className, ...props }: ComponentProps<'thead'>) {
  return <thead className={cn('border-b border-line bg-subtle text-xs text-muted', className)} {...props} />;
}

export function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody className={cn('divide-y divide-line', className)} {...props} />;
}

export function Th({ className, ...props }: ComponentProps<'th'>) {
  return <th className={cn('px-4 py-2.5 font-medium', className)} {...props} />;
}

export function Td({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('px-4 py-3 align-top', className)} {...props} />;
}

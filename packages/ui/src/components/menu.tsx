'use client';

import * as Dropdown from '@radix-ui/react-dropdown-menu';
import type { ComponentProps } from 'react';
import { cn } from '../cn';

export const Menu = Dropdown.Root;
export const MenuTrigger = Dropdown.Trigger;

export function MenuContent({ className, ...props }: ComponentProps<typeof Dropdown.Content>) {
  return (
    <Dropdown.Portal>
      <Dropdown.Content
        sideOffset={6}
        align="start"
        className={cn('z-[1100] min-w-48 rounded-card border border-line bg-surface p-1 shadow-lg', className)}
        {...props}
      />
    </Dropdown.Portal>
  );
}

export function MenuItem({ className, ...props }: ComponentProps<typeof Dropdown.Item>) {
  return (
    <Dropdown.Item
      className={cn('flex min-h-10 cursor-pointer items-center rounded-control px-3 text-sm outline-none data-highlighted:bg-subtle', className)}
      {...props}
    />
  );
}

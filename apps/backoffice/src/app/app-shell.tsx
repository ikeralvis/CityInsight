'use client';

import type { SessionUser } from '@cityinsight/shared';
import { cn, Logo, Skeleton } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearCache } from './use-data';

// 24px line icons, drawn with the current colour.
const ICONS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  reports: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  map: 'M9 4l6 2 5-2v14l-5 2-6-2-5 2V6zm0 0v14m6-12v14',
  analytics: 'M4 20V4m0 16h16M8 16v-4m4 4V8m4 8v-6',
  newReport: 'M12 5v14M5 12h14',
  users: 'M9 11a4 4 0 100-8 4 4 0 000 8zm-6 9a6 6 0 0112 0m2-9a3 3 0 100-6m4 15a5 5 0 00-4-5',
  styleguide: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
};

/** Side menu plus content; on narrow screens the menu sits on top. */
export function AppShell({ user, children }: { user: SessionUser | null; children: React.ReactNode }) {
  const t = useTranslations('nav');
  const roleName = useTranslations('roles');
  const router = useRouter();
  const pathname = usePathname();

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    clearCache();
    router.replace('/login');
  }

  const staff = !!user && user.role !== 'worker';
  const links = [
    { key: 'home', href: '/', visible: staff },
    { key: 'reports', href: '/reports', visible: staff },
    { key: 'map', href: '/map', visible: staff },
    { key: 'analytics', href: '/analytics', visible: staff },
    { key: 'newReport', href: '/new', visible: !!user },
    { key: 'users', href: '/users', visible: user?.role === 'admin' },
    { key: 'styleguide', href: '/styleguide', visible: user?.role === 'admin' },
  ] as const;

  return (
    <div className="flex min-h-screen flex-col bg-subtle md:flex-row">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[1100] focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:font-medium">{t('skip')}</a>
      <aside className="flex flex-col gap-4 bg-[color-mix(in_srgb,var(--brand)_40%,#0b1630)] p-3 text-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:overflow-y-auto print:hidden">
        <p className="flex items-center justify-between gap-2 px-2 pt-2">
          <Logo />
          <span className="rounded-md bg-white/15 px-2 py-0.5 text-xs">{t('demo')}</span>
        </p>
        <nav aria-label={t('menu')} className="flex flex-wrap gap-1 md:flex-col">
          {!user && Array.from({ length: 4 }, (_, i) => <span key={i} aria-hidden className="block h-10 w-28 rounded-control bg-white/10 md:w-full" />)}
          {links.filter((l) => l.visible).map((l) => {
            const active = l.href === '/' ? pathname === '/' : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                data-press
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-10 items-center gap-3 rounded-control px-3 text-sm focus-visible:outline-2 focus-visible:outline-white',
                  active ? 'bg-white font-semibold text-ink' : 'text-white/85 hover:bg-white/10 hover:text-white',
                )}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={ICONS[l.key]} />
                </svg>
                {t(l.key)}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-white/15 pt-3 md:mt-auto">
          {user ? (
            <p className="min-w-0 px-2 text-xs leading-5">
              <span className="block truncate font-medium" title={user.email}>{user.email}</span>
              <span className="text-white/70">{roleName(user.role)}</span>
            </p>
          ) : (
            <Skeleton className="h-8 w-32 opacity-20" />
          )}
          <button type="button" onClick={logout} className="min-h-10 shrink-0 cursor-pointer rounded-control px-3 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">
            {t('logout')}
          </button>
        </div>
      </aside>
      <main id="content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-8 lg:p-10">{children}</main>
    </div>
  );
}

/** The screens without a session (sign in, choose password). */
export function AuthScreen({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTranslations('login');
  return (
    <main className="grid min-h-screen bg-surface lg:grid-cols-[5fr_6fr]">
      <div className="flex flex-col justify-between gap-8 bg-[color-mix(in_srgb,var(--brand)_40%,#0b1630)] p-6 text-white lg:p-12">
        <Logo />
        <p className="max-w-md text-2xl leading-snug font-semibold text-balance lg:text-4xl">{t('claim')}</p>
        <p className="text-sm text-white/70">{t('restricted')}</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-5">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

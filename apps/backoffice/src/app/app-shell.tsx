'use client';

import type { SessionUser } from '@cityinsight/shared';
import { Button, cn } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

/** Side menu plus content; on narrow screens the menu sits on top. */
export function AppShell({ user, children }: { user: SessionUser | null; children: React.ReactNode }) {
  const t = useTranslations('nav');
  const router = useRouter();
  const pathname = usePathname();

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  const links = [
    { href: '/', label: t('home'), visible: !!user && user.role !== 'worker' },
    { href: '/reports', label: t('reports'), visible: !!user && user.role !== 'worker' },
    { href: '/map', label: t('map'), visible: !!user && user.role !== 'worker' },
    { href: '/analytics', label: t('analytics'), visible: !!user && user.role !== 'worker' },
    { href: '/new', label: t('newReport'), visible: true },
    { href: '/users', label: t('users'), visible: user?.role === 'admin' },
    { href: '/styleguide', label: t('styleguide'), visible: user?.role === 'admin' },
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-3 border-b border-line bg-subtle p-3 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0 print:hidden">
        <p className="px-3 py-2 font-semibold">
          CityInsight <span className="font-normal text-muted">· {t('demo')}</span>
        </p>
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {links.filter((l) => l.visible).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? 'page' : undefined}
              className={cn(
                'flex min-h-10 items-center rounded-control px-3 text-sm hover:bg-line/60',
                pathname === l.href && 'bg-primary-soft font-medium text-primary',
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Button variant="ghost" size="sm" className="self-start md:mt-auto" onClick={logout}>
          {t('logout')}
        </Button>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-10">{children}</main>
    </div>
  );
}

/** Centred card for the screens without a session (sign in, choose password). */
export function AuthScreen({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-subtle p-4">
      <div className="flex w-full max-w-sm flex-col gap-5 rounded-card border border-line bg-surface p-8">
        <p className="text-sm font-semibold text-primary">CityInsight</p>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {children}
      </div>
    </main>
  );
}

import { buttonVariants, cn, Logo } from '@cityinsight/ui';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export type Section = 'home' | 'report' | 'actions' | 'mine';

/** Header, coloured band and footer shared by the public pages. */
export async function Site({ current, band, wide = false, children }: { current: Section; band: React.ReactNode; wide?: boolean; children: React.ReactNode }) {
  const t = await getTranslations('site');
  const width = wide ? 'max-w-4xl' : 'max-w-2xl';
  const links = [
    { key: 'home', href: '/' },
    { key: 'report', href: '/aviso' },
    { key: 'actions', href: '/actuaciones' },
    { key: 'mine', href: '/mis-avisos' },
  ] as const;

  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[1100] focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:font-medium">
        {t('skip')}
      </a>
      <header className={cn('bg-dusk px-4 pt-4 text-white', !wide && 'pb-24 sm:pb-28')}>
        <div className={cn('mx-auto flex flex-col gap-10', width)}>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <Logo />
            <nav aria-label={t('menu')} className="-mx-2 flex flex-wrap text-sm">
              {links.map((l) => (
                <Link
                  key={l.key}
                  href={l.href}
                  aria-current={current === l.key ? 'page' : undefined}
                  className={cn('flex min-h-11 items-center px-2 underline-offset-8 hover:underline focus-visible:outline-2 focus-visible:outline-white', current === l.key && 'font-semibold underline decoration-[#ffc94d] decoration-4')}
                >
                  {t(l.key)}
                </Link>
              ))}
            </nav>
          </div>
          {band}
        </div>
      </header>
      {/* On the home page the street is the edge; elsewhere the first card climbs into the sky. */}
      <main id="content" tabIndex={-1} className={cn('relative mx-auto flex w-full flex-col gap-16 px-3', wide ? 'pt-12' : '-mt-16 sm:-mt-20', width)}>
        {children}
      </main>
      <footer className="mt-20 bg-dusk px-4 py-10 text-sm leading-6 text-white/80">
        <div className={cn('mx-auto flex flex-col gap-4', width)}>
          <Logo className="text-white" />
          <p className="text-lg font-semibold text-white">{t('emergency')}</p>
          <p>{t('demo')}</p>
        </div>
      </footer>
    </>
  );
}

export function Title({ title, lead }: { title: string; lead: string }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">{title}</h1>
      <p className="max-w-md text-base leading-7">{lead}</p>
    </div>
  );
}

export const reportButton = () => cn(buttonVariants(), 'min-h-14 px-6 text-base');

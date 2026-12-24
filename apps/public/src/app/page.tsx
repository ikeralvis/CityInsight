import { getTranslations } from 'next-intl/server';
import { ReportForm } from './report-form';

export default async function Page() {
  const t = await getTranslations('page');
  return (
    <>
      <a href="#report" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[1100] focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:font-medium">
        {t('skip')}
      </a>
      <header className="bg-primary px-4 pt-6 pb-24 text-white sm:pb-28">
        <div className="mx-auto flex max-w-2xl flex-col gap-10">
          <p className="font-display text-lg font-semibold">CityInsight</p>
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-4xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">{t('heading')}</h1>
            <p className="max-w-md text-base leading-7">{t('lead')}</p>
          </div>
        </div>
      </header>
      <main id="report" tabIndex={-1} className="relative mx-auto -mt-16 w-full max-w-2xl px-3 sm:-mt-20">
        <ReportForm />
      </main>
      <footer className="mx-auto max-w-2xl px-4 py-8 text-sm leading-6 text-muted">
        <p>{t('emergency')}</p>
        <p>{t('demo')}</p>
      </footer>
    </>
  );
}

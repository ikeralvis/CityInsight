import { Alert } from '@cityinsight/ui';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { ActionList, loadActions } from './actions';
import { reportButton, Site } from './site';
import { Street } from './street';

export default async function HomePage() {
  const t = await getTranslations('home');
  const statusName = await getTranslations('statuses');
  const actions = await loadActions();
  const ongoing = actions?.filter((a) => a.status !== 'resolved').length ?? 0;
  const done = (actions?.length ?? 0) - ongoing;

  return (
    <Site
      current="home"
      wide
      band={
        // The street runs from edge to edge: the sky is the header itself.
        <div className="-mx-4 flex flex-col gap-6">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 lg:px-0">
            <h1 className="font-display text-5xl leading-none font-bold tracking-tight text-balance sm:text-7xl">{t('heading')}</h1>
            <p className="max-w-xl text-lg leading-8 text-white/90">{t('lead')}</p>
          </div>
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-0">
            <Street />
          </div>
        </div>
      }
    >
      <section aria-labelledby="how" className="flex flex-col gap-6 px-1">
        <div className="flex flex-col gap-2">
          <h2 id="how" className="font-display text-3xl font-semibold sm:text-4xl">{t('how')}</h2>
          <p className="max-w-xl leading-7">{t('track.lead')}</p>
        </div>
        {/* The states a report really goes through, in order. */}
        <ol className="flex flex-col sm:flex-row">
          {(['received', 'in_review', 'accepted', 'resolved'] as const).map((step, i) => (
            <li key={step} className="relative flex flex-1 gap-4 pb-6 last:pb-0 sm:flex-col sm:pb-0">
              {i < 3 && <span aria-hidden className="absolute top-3 left-[11px] h-full w-1 bg-primary sm:left-3 sm:h-1 sm:w-full" />}
              <span aria-hidden className={`relative size-7 shrink-0 rounded-full border-4 border-primary ${step === 'resolved' ? 'bg-[#ffc94d]' : 'bg-surface'}`} />
              <span className="flex flex-col gap-1 sm:pr-5">
                <span className="text-lg font-semibold">{statusName(step)}</span>
                <span className="leading-6 text-muted">{t(`track.${step}`)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="doing" className="flex flex-col gap-6 px-1">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="doing" className="font-display text-3xl font-semibold sm:text-4xl">{t('doing')}</h2>
          {actions && actions.length > 0 && (
            <dl className="flex gap-6">
              {([['ongoing', ongoing], ['done', done]] as const).map(([key, value]) => (
                <div key={key} className="flex items-baseline gap-2">
                  <dt className="order-2 text-sm">{t(`figures.${key}`, { count: value })}</dt>
                  <dd className="font-display text-4xl font-bold text-primary tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {actions === null ? (
          <Alert tone="danger">{t('failed')}</Alert>
        ) : actions.length === 0 ? (
          <p className="text-muted">{t('none')}</p>
        ) : (
          <>
            <div className="rounded-xl bg-subtle p-5 sm:p-8">
              <ActionList actions={actions.slice(0, 3)} />
            </div>
            {actions.some((a) => a.isSimulated) && <p className="text-sm text-muted">{t('figures.simulated')}</p>}
            <Link href="/actuaciones" className="flex min-h-11 items-center self-start font-semibold text-primary underline">{t('all')}</Link>
          </>
        )}
      </section>

      <section aria-labelledby="yours" className="flex flex-col items-start gap-4 rounded-xl bg-primary-soft p-6 sm:p-10">
        <h2 id="yours" className="font-display text-2xl font-semibold sm:text-3xl">{t('yours.title')}</h2>
        <p className="max-w-xl leading-7">{t('yours.text')}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/aviso" data-press className={reportButton()}>{t('start')}</Link>
          <Link href="/mis-avisos" className="flex min-h-11 items-center font-semibold text-primary underline">{t('yours.link')}</Link>
        </div>
      </section>
    </Site>
  );
}

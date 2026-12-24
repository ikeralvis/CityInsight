import { Alert, Card } from '@cityinsight/ui';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { ActionList, loadActions } from './actions';
import { reportButton, Site } from './site';
import { Street } from './street';

export default async function HomePage() {
  const t = await getTranslations('home');
  const actions = await loadActions();
  const ongoing = actions?.filter((a) => a.status !== 'resolved').length ?? 0;
  const done = (actions?.length ?? 0) - ongoing;

  return (
    <Site
      current="home"
      wide
      band={
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <h1 className="font-display text-5xl leading-[1.05] font-bold tracking-tight text-balance sm:text-6xl">{t('heading')}</h1>
            <p className="max-w-xl text-lg leading-8">{t('lead')}</p>
          </div>
          <Street />
        </div>
      }
    >
      {actions && actions.length > 0 && (
        <Card className="grid grid-cols-2 gap-4 shadow-lg sm:p-8">
          {([['ongoing', ongoing], ['done', done]] as const).map(([key, value]) => (
            <p key={key} className="flex flex-col">
              <span className="font-display text-5xl font-bold text-primary tabular-nums">{value}</span>
              <span className="leading-6">{t(`figures.${key}`, { count: value })}</span>
            </p>
          ))}
          {actions.some((a) => a.isSimulated) && <p className="col-span-2 text-sm text-muted">{t('figures.simulated')}</p>}
        </Card>
      )}

      <section aria-labelledby="how" className="flex flex-col gap-5 px-1 first:pt-20">
        <h2 id="how" className="font-display text-3xl font-semibold">{t('how')}</h2>
        {/* A real sequence, so it is numbered. */}
        <ol className="grid gap-6 sm:grid-cols-3">
          {(['tell', 'review', 'follow'] as const).map((step, i) => (
            <li key={step} className="flex flex-col gap-2 border-t-4 border-primary pt-4">
              <span aria-hidden className="font-display text-2xl font-bold text-primary">{i + 1}</span>
              <h3 className="text-lg font-semibold">{t(`steps.${step}.title`)}</h3>
              <p className="leading-7 text-muted">{t(`steps.${step}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
        <section aria-labelledby="doing" className="flex flex-col gap-4">
          <h2 id="doing" className="px-1 font-display text-3xl font-semibold">{t('doing')}</h2>
          {actions === null ? (
            <Alert tone="danger">{t('failed')}</Alert>
          ) : actions.length === 0 ? (
            <p className="px-1 text-muted">{t('none')}</p>
          ) : (
            <>
              <Card>
                <ActionList actions={actions.slice(0, 3)} />
              </Card>
              <Link href="/actuaciones" className="flex min-h-11 items-center self-start px-1 font-medium text-primary underline">{t('all')}</Link>
            </>
          )}
        </section>

        <section aria-labelledby="yours" className="flex flex-col items-start gap-4 rounded-2xl bg-primary-soft p-6 sm:p-8">
          <h2 id="yours" className="font-display text-2xl font-semibold">{t('yours.title')}</h2>
          <p className="leading-7">{t('yours.text')}</p>
          <Link href="/mis-avisos" className="flex min-h-11 items-center font-semibold text-primary underline">{t('yours.link')}</Link>
          <Link href="/aviso" className={reportButton()}>{t('start')}</Link>
        </section>
      </div>
    </Site>
  );
}

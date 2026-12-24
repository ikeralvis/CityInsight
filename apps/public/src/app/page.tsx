import { Alert, Card } from '@cityinsight/ui';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { ActionList, loadActions } from './actions';
import { reportButton, Site, Title } from './site';

export default async function HomePage() {
  const t = await getTranslations('home');
  const actions = await loadActions();

  return (
    <Site current="home" band={<Title title={t('heading')} lead={t('lead')} />}>
      <Card className="flex flex-col gap-6 shadow-lg sm:p-8">
        <h2 className="font-display text-2xl font-semibold">{t('how')}</h2>
        {/* A real sequence, so it is numbered. */}
        <ol className="flex flex-col">
          {(['tell', 'review', 'follow'] as const).map((step, i) => (
            <li key={step} className="relative flex gap-4 pb-6 last:pb-0">
              {i < 2 && <span aria-hidden className="absolute top-8 bottom-0 left-4 w-px bg-line" />}
              <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary">{i + 1}</span>
              <div className="flex flex-col gap-1">
                <h3 className="font-semibold">{t(`steps.${step}.title`)}</h3>
                <p className="leading-7 text-muted">{t(`steps.${step}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/aviso" className={reportButton()}>{t('start')}</Link>
      </Card>

      <section aria-labelledby="doing" className="flex flex-col gap-4 px-1">
        <h2 id="doing" className="font-display text-2xl font-semibold">{t('doing')}</h2>
        {actions === null ? (
          <Alert tone="danger">{t('failed')}</Alert>
        ) : actions.length === 0 ? (
          <p className="text-muted">{t('none')}</p>
        ) : (
          <>
            <Card>
              <ActionList actions={actions.slice(0, 3)} />
            </Card>
            <Link href="/actuaciones" className="flex min-h-11 items-center self-start font-medium text-primary underline">{t('all')}</Link>
          </>
        )}
      </section>
    </Site>
  );
}

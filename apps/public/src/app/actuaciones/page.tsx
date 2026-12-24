import { Alert, Card } from '@cityinsight/ui';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { ActionList, loadActions } from '../actions';
import { reportButton, Site, Title } from '../site';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('actions');
  return { title: `${t('heading')} · CityInsight` };
}

export default async function ActionsPage() {
  const t = await getTranslations('actions');
  const actions = await loadActions();
  const groups = [
    { key: 'ongoing', items: actions?.filter((a) => a.status !== 'resolved') ?? [] },
    { key: 'done', items: actions?.filter((a) => a.status === 'resolved') ?? [] },
  ] as const;

  return (
    <Site current="actions" band={<Title title={t('heading')} lead={t('lead')} />}>
      {actions === null ? (
        <Card><Alert tone="danger">{t('failed')}</Alert></Card>
      ) : (
        groups.map(({ key, items }) => (
          <Card key={key} className="flex flex-col gap-4 shadow-lg">
            <h2 className="font-display text-2xl font-semibold">{t(key)}</h2>
            {items.length === 0 ? <p className="text-muted">{t('none')}</p> : <ActionList actions={items} />}
          </Card>
        ))
      )}
      <Link href="/aviso" className={reportButton()}>{t('start')}</Link>
    </Site>
  );
}

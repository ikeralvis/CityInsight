import { Alert } from '@cityinsight/ui';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Site, Title } from '../site';
import { MyReports } from './my-reports';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('mine');
  return { title: `${t('heading')} · CityInsight` };
}

export default async function MyReportsPage() {
  const t = await getTranslations('mine');
  return (
    <Site current="mine" band={<Title title={t('heading')} lead={t('lead')} />}>
      {process.env.MAIL_DISABLED === 'true' && <Alert tone="warning">{t('noMail')}</Alert>}
      <MyReports />
    </Site>
  );
}

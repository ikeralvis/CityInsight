import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Site, Title } from '../site';
import { ReportForm } from './report-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('page');
  return { title: `${t('heading')} · CityInsight` };
}

export default async function ReportPage() {
  const t = await getTranslations('page');
  return (
    <Site current="report" band={<Title title={t('heading')} lead={t('lead')} />}>
      <ReportForm />
    </Site>
  );
}

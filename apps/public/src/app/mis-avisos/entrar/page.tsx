import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Site, Title } from '../../site';
import { Enter } from './enter';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('enter');
  return { title: `${t('heading')} · CityInsight` };
}

export default async function EnterPage() {
  const t = await getTranslations('enter');
  return (
    <Site current="mine" band={<Title title={t('heading')} lead={t('lead')} />}>
      <Enter />
    </Site>
  );
}

import { getTranslations } from 'next-intl/server';
import { ReportForm } from './report-form';

export default async function Page() {
  const t = await getTranslations('page');
  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: 16 }}>
      <h1>{t('heading')}</h1>
      <p>{t('demo')}</p>
      <ReportForm />
    </main>
  );
}

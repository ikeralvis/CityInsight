'use client';

import type { DashboardSummary, ReportSummary } from '@cityinsight/shared';
import {
  Alert,
  Badge,
  buttonVariants,
  PageHeader,
  SectionTitle,
  StatCard,
  Table,
  TableBody,
  TableHead,
  Td,
  Text,
  Th,
} from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from './app-shell';
import { useSession } from './session';

const REFRESH_MS = 60_000;

export default function HomePage() {
  const t = useTranslations('home');
  const categoryName = useTranslations('categories');
  const statusName = useTranslations('statuses');
  const format = useFormatter();
  const router = useRouter();
  const user = useSession();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [latest, setLatest] = useState<ReportSummary[]>([]);
  const [failed, setFailed] = useState(false);

  // Workers cannot see reports: their home is the form.
  useEffect(() => {
    if (user?.role === 'worker') router.replace('/new');
  }, [user, router]);

  useEffect(() => {
    if (!user || user.role === 'worker') return;
    async function load() {
      try {
        const [a, b] = await Promise.all([fetch('/api/dashboard'), fetch('/api/reports')]);
        if (!a.ok || !b.ok) return setFailed(true);
        setSummary((await a.json()) as DashboardSummary);
        setLatest(((await b.json()) as ReportSummary[]).slice(0, 5));
        setFailed(false);
      } catch {
        setFailed(true);
      }
    }
    void load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [user]);

  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' });

  return (
    <AppShell user={user}>
      <PageHeader
        title={t('heading')}
        description={t('lead')}
        actions={<Link href="/map" className={buttonVariants({ variant: 'secondary' })}>{t('openMap')}</Link>}
      />
      {failed && <Alert tone="danger">{t('failed')}</Alert>}
      {summary && (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            <StatCard label={t('open')} value={summary.open} hint={t('simulatedCount', { count: summary.simulatedOpen })} />
            <StatCard label={t('new')} value={summary.newLast7Days} />
            <StatCard label={t('alerts')} value={summary.alerts.length} hint={t('rule')} />
          </div>

          <section aria-labelledby="alerts" className="flex flex-col gap-3">
            <SectionTitle id="alerts">{t('activeAlerts')}</SectionTitle>
            {summary.alerts.length === 0 && <Text muted>{t('noAlerts')}</Text>}
            <ul className="grid gap-3 lg:grid-cols-2">
              {summary.alerts.map((a) => (
                <li key={a.categoryId}>
                  <Alert tone="warning" title={t('alertTitle', { category: categoryName(a.categorySlug), count: a.count })}>
                    <p>
                      {t('alertDetail', { date: date(a.latestAt) })}
                      {a.simulated > 0 && ` · ${t('simulatedCount', { count: a.simulated })}`}
                    </p>
                    <Link href={`/reports?categoryId=${a.categoryId}`} className="font-medium underline">
                      {t('seeReports', { category: categoryName(a.categorySlug) })}
                    </Link>
                  </Alert>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="latest" className="flex flex-col gap-3">
            <SectionTitle id="latest">{t('latest')}</SectionTitle>
            <Table>
              <TableHead>
                <tr>
                  <Th>{t('description')}</Th>
                  <Th>{t('category')}</Th>
                  <Th>{t('date')}</Th>
                  <Th>{t('status')}</Th>
                </tr>
              </TableHead>
              <TableBody>
                {latest.map((r) => (
                  <tr key={r.id}>
                    <Td>
                      {r.description} {r.isSimulated && <Badge tone="warning">{t('simulated')}</Badge>}
                    </Td>
                    <Td>{categoryName(r.categorySlug)}</Td>
                    <Td className="whitespace-nowrap">{date(r.createdAt)}</Td>
                    <Td><Badge>{statusName(r.status)}</Badge></Td>
                  </tr>
                ))}
              </TableBody>
            </Table>
          </section>
        </>
      )}
    </AppShell>
  );
}

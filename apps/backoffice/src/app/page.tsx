'use client';

import { ALERT_TRANSITIONS, type AlertStatus, type DashboardSummary, type KpiState, type ReportSummary } from '@cityinsight/shared';
import {
  Alert,
  Badge,
  Button,
  buttonVariants,
  Loading,
  PageHeader,
  SectionTitle,
  Skeleton,
  SkeletonRows,
  StatCard,
  Table,
  TableBody,
  TableHead,
  Td,
  Text,
  Th,
  type Tone,
} from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from './app-shell';
import { Overview } from './overview';
import { STATUS_TONES } from './report-status';
import { useSession } from './session';

const REFRESH_MS = 60_000;

// Always with a text label: the state is never told by colour alone.
const KPI_TONES: Record<KpiState, Tone> = { normal: 'success', warning: 'warning', critical: 'danger' };

export default function HomePage() {
  const t = useTranslations('home');
  const categoryName = useTranslations('categories');
  const statusName = useTranslations('statuses');
  const format = useFormatter();
  const router = useRouter();
  const user = useSession();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [failed, setFailed] = useState(false);
  const [changeFailed, setChangeFailed] = useState(false);
  const [version, setVersion] = useState(0);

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
        setReports((await b.json()) as ReportSummary[]);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    }
    void load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [user, version]);

  async function changeAlert(categoryId: number, status: AlertStatus) {
    const res = await fetch(`/api/alerts/${categoryId}/status`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status }),
    }).catch(() => null);
    setChangeFailed(!res?.ok);
    setVersion((v) => v + 1);
  }

  const latest = [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' });

  return (
    <AppShell user={user}>
      <PageHeader
        title={t('heading')}
        description={t('lead')}
        actions={<Link href="/map" className={buttonVariants({ variant: 'secondary' })}>{t('openMap')}</Link>}
      />
      {failed && <Alert tone="danger">{t('failed')}</Alert>}
      {!summary && !failed && (
        <Loading label={t('loading')}>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-card" />)}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Skeleton className="h-64 rounded-card" />
            <Skeleton className="h-64 rounded-card" />
          </div>
          <SkeletonRows />
        </Loading>
      )}
      {summary && (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            {summary.kpis.map((kpi) => (
              <StatCard
                key={kpi.key}
                label={t(`kpi.${kpi.key}`)}
                value={kpi.value}
                hint={
                  <span className="flex flex-col items-start gap-1">
                    <Badge tone={KPI_TONES[kpi.state]}>{t(`state.${kpi.state}`)}</Badge>
                    {kpi.key === 'open' && t('simulatedCount', { count: summary.simulatedOpen })}
                  </span>
                }
              />
            ))}
          </div>

          <Overview reports={reports} />

          <section aria-labelledby="alerts" className="flex flex-col gap-3">
            <SectionTitle id="alerts">{t('activeAlerts')}</SectionTitle>
            <Text muted>{t('rule')}</Text>
            {changeFailed && <Alert tone="danger">{t('changeFailed')}</Alert>}
            {summary.alerts.length === 0 && <Text muted>{t('noAlerts')}</Text>}
            <ul className="grid gap-3 lg:grid-cols-2">
              {summary.alerts.map((a) => (
                <li key={a.categoryId}>
                  <Alert tone={a.status === 'new' ? 'warning' : 'info'} title={t('alertTitle', { category: categoryName(a.categorySlug), count: a.count })}>
                    <div className="flex flex-col items-start gap-2">
                      <Badge tone={a.status === 'new' ? 'danger' : 'neutral'}>{t(`alertStatus.${a.status}`)}</Badge>
                      <p>
                        {a.latestAt && t('alertDetail', { date: date(a.latestAt) })}
                        {a.simulated > 0 && `. ${t('simulatedCount', { count: a.simulated })}`}
                      </p>
                      <Link href={`/reports?categoryId=${a.categoryId}`} className="font-medium underline">
                        {t('seeReports', { category: categoryName(a.categorySlug) })}
                      </Link>
                      <div className="flex flex-wrap gap-2">
                        {ALERT_TRANSITIONS[a.status].map((to) => (
                          <Button key={to} variant="secondary" size="sm" onClick={() => changeAlert(a.categoryId, to)}>
                            {t(`alertAction.${to}`)}
                            <span className="sr-only">: {categoryName(a.categorySlug)}</span>
                          </Button>
                        ))}
                      </div>
                    </div>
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
                      <Link href={`/reports/${r.id}`} className="hover:text-primary hover:underline">{r.description}</Link> {r.isSimulated && <Badge tone="warning">{t('simulated')}</Badge>}
                    </Td>
                    <Td>{categoryName(r.categorySlug)}</Td>
                    <Td className="whitespace-nowrap">{date(r.createdAt)}</Td>
                    <Td><Badge tone={STATUS_TONES[r.status]}>{statusName(r.status)}</Badge></Td>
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

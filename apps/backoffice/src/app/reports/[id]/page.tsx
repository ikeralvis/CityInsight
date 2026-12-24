'use client';

import { REPORT_TRANSITIONS, type ReportDetail, type ReportStatus } from '@cityinsight/shared';
import { Alert, Badge, Button, Card, Loading, PageHeader, Skeleton, SectionTitle, Text } from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppShell } from '../../app-shell';
import { STATUS_TONES } from '../../report-status';
import { useSession } from '../../session';
import { PriorityCard } from './priority';
import { PublicationCard } from './publication';

export default function ReportPage() {
  const t = useTranslations('report');
  const statusName = useTranslations('statuses');
  const categoryName = useTranslations('categories');
  const urgencyName = useTranslations('urgencies');
  const format = useFormatter();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const user = useSession();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [error, setError] = useState<'notFound' | 'conflict' | 'failed' | null>(null);
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    fetch(`/api/reports/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (res.status === 401) return router.replace('/login');
        if (!res.ok) return setError(res.status === 404 || res.status === 400 ? 'notFound' : 'failed');
        setReport((await res.json()) as ReportDetail);
      })
      .catch(() => setError('failed'));
  }, [id, router, version]);

  async function change(status: ReportStatus) {
    // Discarding cannot be undone.
    if (status === 'discarded' && !window.confirm(t('confirmDiscard'))) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(id)}/status`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) setReport((await res.json()) as ReportDetail);
      else if (res.status === 409) {
        setError('conflict');
        setVersion((v) => v + 1);
      } else setError('failed');
    } catch {
      setError('failed');
    }
    setSaving(false);
  }

  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Madrid' });
  const next = report ? REPORT_TRANSITIONS[report.status] : [];

  return (
    <AppShell user={user}>
      <Link href="/reports" className="text-sm font-medium text-primary underline">{t('back')}</Link>
      <PageHeader title={t('heading')} description={report ? `${categoryName(report.categorySlug)}, ${date(report.createdAt)}` : undefined} />
      {error && <Alert tone="danger">{t(error)}</Alert>}
      {!report && !error && (
        <Loading label={t('loading')}>
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
            <Skeleton className="h-72 rounded-card" />
            <Skeleton className="h-48 rounded-card" />
          </div>
        </Loading>
      )}
      {report && (
        <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
          <Card className="flex flex-col items-start gap-3">
            <Badge tone={STATUS_TONES[report.status]}>{statusName(report.status)}</Badge>
            <Text className="text-base">{report.description}</Text>
            {report.isSimulated && <Badge tone="warning">{t('simulated')}</Badge>}
            <Text muted>{t('location', { lat: report.location.lat.toFixed(5), lng: report.location.lng.toFixed(5) })}</Text>
            {report.fromWorker && (
              <Text muted>
                {t('worker')}
                {report.observedUrgency && `. ${t('urgency', { value: urgencyName(report.observedUrgency) })}`}
                {report.actionTaken && `. ${t('actionTaken', { value: report.actionTaken })}`}
              </Text>
            )}
            {report.hasPhoto && (
              // eslint-disable-next-line @next/next/no-img-element -- private image, served by the API
              <img src={`/api/reports/${report.id}/photo`} alt={t('photoAlt')} className="max-h-96 rounded-card border border-line" />
            )}
          </Card>
          <div className="flex flex-col gap-6">
            <Card className="flex flex-col gap-3">
              <SectionTitle>{t('manage')}</SectionTitle>
              {next.length === 0 && <Text muted>{t('final')}</Text>}
              {next.map((status) => (
                <Button key={status} variant={status === 'discarded' ? 'danger' : 'primary'} disabled={saving} onClick={() => change(status)}>
                  {t(`to.${status}`)}
                </Button>
              ))}
            </Card>
            <PriorityCard key={report.id} report={report} onChange={setReport} />
            <PublicationCard report={report} onChange={setReport} />
            <Card className="flex flex-col gap-3">
              <SectionTitle>{t('history')}</SectionTitle>
              <ol className="flex flex-col gap-3 text-sm">
                <li>{t('created', { date: date(report.createdAt) })}</li>
                {report.history.map((h) => (
                  <li key={h.at} className="border-l-2 border-line pl-3">
                    <span className="font-medium">{statusName(h.to)}</span>
                    <br />
                    <span className="text-muted">{date(h.at)}{h.by && `, ${h.by}`}</span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}

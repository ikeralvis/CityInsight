'use client';

import { REPORT_TRANSITIONS, type ReportDetail, type ReportStatus } from '@cityinsight/shared';
import { Alert, Badge, Button, Card, Loading, PageHeader, Skeleton, SectionTitle, Text } from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { AppShell } from '../../app-shell';
import { STATUS_TONES } from '../../report-status';
import { useSession } from '../../session';
import { useData } from '../../use-data';
import { LocationCard } from './location';
import { PriorityCard } from './priority';
import { PublicationCard } from './publication';

export default function ReportPage() {
  const t = useTranslations('report');
  const statusName = useTranslations('statuses');
  const categoryName = useTranslations('categories');
  const urgencyName = useTranslations('urgencies');
  const format = useFormatter();
  const { id } = useParams<{ id: string }>();
  const user = useSession();
  const [problem, setProblem] = useState<'conflict' | 'failed' | null>(null);
  const [saving, setSaving] = useState(false);
  const detail = useData<ReportDetail>(`/api/reports/${encodeURIComponent(id)}`);
  const report = detail.data;
  const setReport = detail.setData;
  const error = problem ?? (detail.error === null ? null : detail.error === 404 || detail.error === 400 ? 'notFound' : 'failed');

  async function change(status: ReportStatus) {
    // Discarding cannot be undone.
    if (status === 'discarded' && !window.confirm(t('confirmDiscard'))) return;
    setSaving(true);
    setProblem(null);
    try {
      const res = await fetch(`/api/reports/${encodeURIComponent(id)}/status`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) setReport((await res.json()) as ReportDetail);
      else if (res.status === 409) {
        setProblem('conflict');
        detail.reload();
      } else setProblem('failed');
    } catch {
      setProblem('failed');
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
          <div className="flex min-w-0 flex-col gap-6">
          <Card className="flex flex-col items-start gap-3">
            <Badge tone={STATUS_TONES[report.status]}>{statusName(report.status)}</Badge>
            <Text className="text-base">{report.description}</Text>
            {report.isSimulated && <Badge tone="warning">{t('simulated')}</Badge>}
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
          <LocationCard report={report} />
          </div>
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

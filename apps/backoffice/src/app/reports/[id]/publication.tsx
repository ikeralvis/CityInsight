'use client';

import { PUBLISHABLE_STATUSES, publicationSchema, type ReportDetail } from '@cityinsight/shared';
import { Alert, Button, Card, Field, Input, SectionTitle, Text, Textarea } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

/** What the public page will say about this report (HU-16). Starts empty: nothing is copied from the citizen. */
export function PublicationCard({ report, onChange }: { report: ReportDetail; onChange: (report: ReportDetail) => void }) {
  const t = useTranslations('publication');
  const [zone, setZone] = useState(report.publication?.zone ?? '');
  const [note, setNote] = useState(report.publication?.note ?? '');
  const [message, setMessage] = useState<'saved' | 'withdrawn' | 'missing' | 'failed' | null>(null);
  const [saving, setSaving] = useState(false);
  const allowed = PUBLISHABLE_STATUSES.includes(report.status);

  async function send(path: string, body: object | undefined, done: 'saved' | 'withdrawn') {
    setSaving(true);
    setMessage(null);
    const res = await fetch(`/api/reports/${report.id}/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    }).catch(() => null);
    if (res?.ok) onChange((await res.json()) as ReportDetail);
    setMessage(res?.ok ? done : 'failed');
    setSaving(false);
  }

  async function publish(event: FormEvent) {
    event.preventDefault();
    const input = publicationSchema.safeParse({ zone, note });
    if (!input.success) return setMessage('missing');
    await send('publication', input.data, 'saved');
  }

  async function withdraw() {
    await send('publication/withdraw', undefined, 'withdrawn');
    setZone('');
    setNote('');
  }

  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle>{t('heading')}</SectionTitle>
      {!allowed ? (
        <Text muted>{t(report.status === 'discarded' ? 'discarded' : 'reviewFirst')}</Text>
      ) : (
        <form onSubmit={publish} noValidate className="flex flex-col gap-4">
          <Text muted>{t('help')}</Text>
          <Field label={t('zone')} htmlFor="zone">
            <Input id="zone" maxLength={80} value={zone} onChange={(e) => setZone(e.target.value)} />
          </Field>
          <Field label={t('note')} htmlFor="note">
            <Textarea id="note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {message && <Alert tone={message === 'missing' || message === 'failed' ? 'danger' : 'success'}>{t(message)}</Alert>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>{t(report.publication ? 'update' : 'publish')}</Button>
            {report.publication && (
              <Button variant="danger" disabled={saving} onClick={withdraw}>{t('withdraw')}</Button>
            )}
          </div>
        </form>
      )}
    </Card>
  );
}

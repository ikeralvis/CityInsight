'use client';

import { PRIORITY_MAX, prioritySchema, SIMILAR_DAYS, SIMILAR_METERS, type ReportDetail } from '@cityinsight/shared';
import { Alert, Button, Card, Field, Input, SectionTitle, Text } from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';

/** The number, why it is that number (HU-09) and the manager's correction (HU-10). */
export function PriorityCard({ report, onChange }: { report: ReportDetail; onChange: (report: ReportDetail) => void }) {
  const t = useTranslations('priority');
  const statusName = useTranslations('statuses');
  const format = useFormatter();
  const [value, setValue] = useState('');
  const [error, setError] = useState<'invalid' | 'failed' | null>(null);
  const [saving, setSaving] = useState(false);
  const { priority, similarReports } = report;

  async function send(next: number | null) {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/reports/${report.id}/priority`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ value: next }),
    }).catch(() => null);
    if (res?.ok) {
      onChange((await res.json()) as ReportDetail);
      setValue('');
    } else setError('failed');
    setSaving(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = prioritySchema.safeParse({ value: Number(value) });
    if (!input.success) return setError('invalid');
    void send(input.data.value);
  }

  return (
    <Card className="flex flex-col gap-3">
      <SectionTitle>{t('heading')}</SectionTitle>
      {!priority ? (
        <Text muted>{t('closed')}</Text>
      ) : (
        <>
          <p className="text-3xl font-semibold tabular-nums">{priority.value}</p>
          {priority.manual && <Text>{t('manual')}</Text>}
          <Text muted>
            {t('rule', { weight: priority.weight, similar: priority.similar, total: priority.weight * priority.similar })}
          </Text>
          <Text muted>{t('counted', { meters: SIMILAR_METERS, days: SIMILAR_DAYS })}</Text>
          {similarReports.length > 0 && (
            <ul className="flex flex-col gap-2 text-sm">
              {similarReports.map((r) => (
                <li key={r.id} className="border-l-2 border-line pl-3">
                  <Link href={`/reports/${r.id}`} className="font-medium hover:text-primary hover:underline">{r.description}</Link>
                  <br />
                  <span className="text-muted">
                    {format.dateTime(new Date(r.createdAt), { dateStyle: 'medium', timeZone: 'Europe/Madrid' })}, {statusName(r.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={submit} noValidate className="flex flex-col gap-3 border-t border-line pt-3">
            <Field label={t('set')} htmlFor="priority">
              <Input id="priority" type="number" inputMode="numeric" min={1} max={PRIORITY_MAX} value={value} onChange={(e) => setValue(e.target.value)} />
            </Field>
            {error && <Alert tone="danger">{t(error, { max: PRIORITY_MAX })}</Alert>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="secondary" disabled={saving}>{t('apply')}</Button>
              {priority.manual && (
                <Button variant="secondary" disabled={saving} onClick={() => send(null)}>{t('reset')}</Button>
              )}
            </div>
          </form>
        </>
      )}
    </Card>
  );
}

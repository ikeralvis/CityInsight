'use client';

import { accessRequestSchema, type CitizenArea, type ReportStatus } from '@cityinsight/shared';
import { Alert, Badge, Button, buttonVariants, Card, Field, Input, type Tone } from '@cityinsight/ui';
import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';

const TONES: Record<ReportStatus, Tone> = { received: 'neutral', in_review: 'warning', accepted: 'info', resolved: 'success', discarded: 'neutral' };

type View = { kind: 'loading' } | { kind: 'signedOut' } | { kind: 'failed' } | { kind: 'in'; area: CitizenArea };

export function MyReports() {
  const t = useTranslations('mine');
  const [view, setView] = useState<View>({ kind: 'loading' });

  useEffect(() => {
    fetch('/api/public/access/reports')
      .then(async (res) => {
        if (res.status === 401) return setView({ kind: 'signedOut' });
        if (!res.ok) return setView({ kind: 'failed' });
        setView({ kind: 'in', area: (await res.json()) as CitizenArea });
      })
      .catch(() => setView({ kind: 'failed' }));
  }, []);

  if (view.kind === 'signedOut') return <AccessForm />;
  if (view.kind === 'in') return <ReportList area={view.area} onLogout={() => setView({ kind: 'signedOut' })} />;
  return (
    <Card className="shadow-lg">
      {view.kind === 'failed' ? <Alert tone="danger">{t('failed')}</Alert> : <p role="status">{t('loading')}</p>}
    </Card>
  );
}

function AccessForm() {
  const t = useTranslations('mine');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'invalid' | 'tooMany' | 'failed'>('idle');

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = accessRequestSchema.safeParse({ email });
    if (!input.success) return setState('invalid');
    setState('sending');
    const res = await fetch('/api/public/access/request', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input.data),
    }).catch(() => null);
    setState(res?.ok ? 'sent' : res?.status === 429 ? 'tooMany' : 'failed');
  }

  return (
    <Card className="flex flex-col gap-4 shadow-lg sm:p-8">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <p className="leading-7">{t('help')}</p>
        <Field label={t('email')} htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            className="text-base"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={state === 'invalid'}
          />
        </Field>
        <div aria-live="polite">
          {state === 'sent' && <Alert tone="success">{t('sent')}</Alert>}
          {(state === 'invalid' || state === 'tooMany' || state === 'failed') && <Alert tone="danger">{t(state)}</Alert>}
        </div>
        <Button type="submit" disabled={state === 'sending'} className="min-h-14 text-base">{t('send')}</Button>
      </form>
    </Card>
  );
}

function ReportList({ area, onLogout }: { area: CitizenArea; onLogout: () => void }) {
  const t = useTranslations('mine');
  const categoryName = useTranslations('categories');
  const statusName = useTranslations('statuses');
  const format = useFormatter();
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'long', timeZone: 'Europe/Madrid' });

  async function logout() {
    const res = await fetch('/api/public/access/logout', { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } }).catch(() => null);
    if (res?.ok) onLogout();
  }

  return (
    <>
      <Card className="flex flex-col gap-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm wrap-anywhere">{t('signedInAs', { email: area.email })}</p>
          <Button variant="secondary" onClick={logout} className="min-h-11">{t('logout')}</Button>
        </div>
        {area.reports.length === 0 && <p className="text-muted">{t('none')}</p>}
        <ul className="divide-y divide-line">
          {area.reports.map((r) => (
            <li key={r.id} className="flex flex-col gap-2 py-4 last:pb-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">{categoryName(r.categorySlug)}</h2>
                <Badge tone={TONES[r.status]}>{statusName(r.status)}</Badge>
              </div>
              <p className="leading-7 break-words">{r.description}</p>
              {r.note && <p className="rounded-control bg-primary-soft p-3 leading-7">{t('note', { note: r.note })}</p>}
              <ol className="text-sm leading-6 text-muted">
                <li>{t('step', { status: statusName('received'), date: date(r.createdAt) })}</li>
                {r.history.map((h) => (
                  <li key={h.at}>{t('step', { status: statusName(h.status), date: date(h.at) })}</li>
                ))}
              </ol>
              <p className="text-sm break-all text-muted">{t('reference', { id: r.id })}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Link href="/aviso" className={`${buttonVariants()} min-h-14 px-6 text-base`}>{t('new')}</Link>
    </>
  );
}

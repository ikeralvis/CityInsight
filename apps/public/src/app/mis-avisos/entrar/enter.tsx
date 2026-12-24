'use client';

import { Alert, Button, Card } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** A button, not an automatic sign-in: mail scanners open links and would spend the token. */
export function Enter() {
  const t = useTranslations('enter');
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'sending' | 'invalid' | 'failed'>('idle');

  async function enter() {
    setState('sending');
    const res = await fetch('/api/public/access/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: window.location.hash.slice(1) }),
    }).catch(() => null);
    if (res?.ok) return router.replace('/mis-avisos');
    setState(res?.status === 401 ? 'invalid' : 'failed');
  }

  return (
    <Card className="flex flex-col gap-4 shadow-lg sm:p-8">
      <div aria-live="polite">
        {state === 'invalid' && <Alert tone="danger">{t('invalid')}</Alert>}
        {state === 'failed' && <Alert tone="danger">{t('failed')}</Alert>}
      </div>
      {state === 'invalid' ? (
        <Link href="/mis-avisos" className="flex min-h-11 items-center font-medium text-primary underline">{t('again')}</Link>
      ) : (
        <Button onClick={enter} disabled={state === 'sending'} className="min-h-14 text-base">{t('submit')}</Button>
      )}
    </Card>
  );
}

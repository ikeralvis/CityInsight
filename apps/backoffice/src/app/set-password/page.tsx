'use client';

import { isWeakPassword, PASSWORD_MIN_LENGTH } from '@cityinsight/shared';
import { Alert, Button, buttonVariants, Field, Input } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AuthScreen } from '../app-shell';

export default function SetPasswordPage() {
  const t = useTranslations('password');
  const [state, setState] = useState<'idle' | 'done' | 'invalid' | 'short' | 'weak' | 'failed'>('idle');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get('password'));
    if (password.length < PASSWORD_MIN_LENGTH) return setState('short');
    if (isWeakPassword(password)) return setState('weak');
    const token = window.location.hash.slice(1);
    try {
      const res = await fetch('/api/auth/set-password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      setState(res.ok ? 'done' : res.status === 400 ? 'invalid' : 'failed');
    } catch {
      setState('failed');
    }
  }

  return (
    <AuthScreen title={t('heading')}>
      {state === 'done' ? (
        <>
          <Alert tone="success">{t('done')}</Alert>
          <Link href="/login" className={buttonVariants()}>{t('login')}</Link>
        </>
      ) : (
        <form onSubmit={submit} method="post" className="flex flex-col gap-4">
          <Field label={t('password')} htmlFor="password">
            <Input id="password" name="password" type="password" autoComplete="new-password" required />
          </Field>
          {state !== 'idle' && <Alert tone="danger">{t(state)}</Alert>}
          <Button type="submit">{t('submit')}</Button>
        </form>
      )}
    </AuthScreen>
  );
}

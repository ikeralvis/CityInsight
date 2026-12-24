'use client';

import { PASSWORD_MIN_LENGTH } from '@cityinsight/shared';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';

export default function SetPasswordPage() {
  const t = useTranslations('password');
  const [state, setState] = useState<'idle' | 'done' | 'invalid' | 'short' | 'failed'>('idle');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get('password'));
    if (password.length < PASSWORD_MIN_LENGTH) return setState('short');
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
    <main style={{ maxWidth: 360, margin: '0 auto', padding: 16 }}>
      <h1>{t('heading')}</h1>
      {state === 'done' ? (
        <p role="status">{t('done')} <Link href="/login">{t('login')}</Link></p>
      ) : (
        <form onSubmit={submit} method="post">
          <p>
            <label htmlFor="password">{t('password')}</label>
            <br />
            <input id="password" name="password" type="password" autoComplete="new-password" required />
          </p>
          {state !== 'idle' && <p role="alert">{t(state)}</p>}
          <button type="submit">{t('submit')}</button>
        </form>
      )}
    </main>
  );
}

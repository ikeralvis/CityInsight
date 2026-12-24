'use client';

import { Alert, Button, Field, Input } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AuthScreen } from '../app-shell';
import { clearCache } from '../use-data';

export default function LoginPage() {
  const t = useTranslations('login');
  const router = useRouter();
  const [error, setError] = useState<'rejected' | 'tooMany' | 'failed' | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: data.get('email'), password: data.get('password') }),
      });
      if (res.ok) {
        clearCache();
        return router.replace('/');
      }
      setError(res.status === 401 || res.status === 400 ? 'rejected' : res.status === 429 ? 'tooMany' : 'failed');
    } catch {
      setError('failed');
    }
    setSending(false);
  }

  return (
    <AuthScreen title={t('heading')}>
      <form onSubmit={submit} method="post" className="flex flex-col gap-4">
        <Field label={t('email')} htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="username" spellCheck={false} required />
        </Field>
        <Field label={t('password')} htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        {error && <Alert tone="danger">{t(error)}</Alert>}
        <Button type="submit" disabled={sending}>{t('submit')}</Button>
      </form>
    </AuthScreen>
  );
}

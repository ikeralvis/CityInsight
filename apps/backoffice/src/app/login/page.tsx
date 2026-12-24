'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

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
      if (res.ok) return router.replace('/');
      setError(res.status === 401 || res.status === 400 ? 'rejected' : res.status === 429 ? 'tooMany' : 'failed');
    } catch {
      setError('failed');
    }
    setSending(false);
  }

  return (
    <main style={{ maxWidth: 360, margin: '0 auto', padding: 16 }}>
      <h1>{t('heading')}</h1>
      <form onSubmit={submit} method="post">
        <p>
          <label htmlFor="email">{t('email')}</label>
          <br />
          <input id="email" name="email" type="email" autoComplete="username" required />
        </p>
        <p>
          <label htmlFor="password">{t('password')}</label>
          <br />
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </p>
        {error && <p role="alert">{t(error)}</p>}
        <button type="submit" disabled={sending}>{t('submit')}</button>
      </form>
    </main>
  );
}

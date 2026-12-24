'use client';

import type { SessionUser } from '@cityinsight/shared';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/** The signed-in user, or a redirect to /login. The API enforces permissions; this only shapes the UI. */
export function useSession() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(async (res) => {
        if (res.status === 401) return router.replace('/login');
        if (res.ok) setUser((await res.json()) as SessionUser);
      })
      .catch(() => setUser(null));
  }, [router]);

  return user;
}

export function Nav({ user }: { user: SessionUser | null }) {
  const t = useTranslations('nav');
  const router = useRouter();

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  return (
    <nav style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      {user && user.role !== 'worker' && <Link href="/">{t('reports')}</Link>}
      <Link href="/new">{t('newReport')}</Link>
      {user?.role === 'admin' && <Link href="/users">{t('users')}</Link>}
      <button type="button" onClick={logout}>{t('logout')}</button>
    </nav>
  );
}

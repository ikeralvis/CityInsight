'use client';

import type { SessionUser } from '@cityinsight/shared';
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

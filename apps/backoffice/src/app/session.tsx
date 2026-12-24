'use client';

import type { SessionUser } from '@cityinsight/shared';
import { useData } from './use-data';

/** The signed-in user, or a redirect to /login. The API enforces permissions; this only shapes the UI. */
export const useSession = () => useData<SessionUser>('/api/auth/me').data;

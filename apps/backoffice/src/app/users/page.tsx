'use client';

import type { UserSummary } from '@cityinsight/shared';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Nav, useSession } from '../session';

export default function UsersPage() {
  const t = useTranslations('users');
  const roleName = useTranslations('roles');
  const user = useSession();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const res = await fetch('/api/users');
    if (res.ok) setUsers((await res.json()) as UserSummary[]);
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') void load();
  }, [user, load]);

  async function invite(email: string, role: string) {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, role }),
    });
    if (res.status === 201) {
      const { mailed } = (await res.json()) as { mailed: boolean };
      setMessage(mailed ? t('invited', { email }) : t('notMailed'));
    } else setMessage(t(res.status === 409 ? 'exists' : 'failed'));
    await load();
  }

  async function deactivate(id: string) {
    const res = await fetch(`/api/users/${id}/deactivate`, { method: 'POST' });
    setMessage(res.ok ? '' : t('failed'));
    await load();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    await invite(String(data.get('email')), String(data.get('role')));
    form.reset();
  }

  return (
    <main style={{ padding: 16 }}>
      <Nav user={user} />
      <h1>{t('heading')}</h1>
      {user?.role === 'admin' && (
        <>
          <form onSubmit={submit}>
            <label>{t('email')} <input name="email" type="email" required /></label>{' '}
            <label>
              {t('role')}{' '}
              <select name="role">
                <option value="worker">{roleName('worker')}</option>
                <option value="manager">{roleName('manager')}</option>
              </select>
            </label>{' '}
            <button type="submit">{t('invite')}</button>
          </form>
          <p role="status">{message}</p>
          <table border={1} cellPadding={6}>
            <thead>
              <tr>
                <th>{t('email')}</th>
                <th>{t('role')}</th>
                <th>{t('state')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.email}</td>
                  <td>{roleName(u.role)}</td>
                  <td>{t(u.active ? 'active' : 'inactive')}</td>
                  <td>
                    {u.role !== 'admin' && (u.active ? (
                      <button type="button" onClick={() => deactivate(u.id)}>{t('deactivate')}</button>
                    ) : (
                      <button type="button" onClick={() => invite(u.email, u.role)}>{t('reinvite')}</button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}

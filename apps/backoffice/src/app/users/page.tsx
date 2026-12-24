'use client';

import type { UserSummary } from '@cityinsight/shared';
import { Alert, Badge, Button, Card, Field, Input, Loading, PageHeader, SkeletonRows, Select, Table, TableBody, TableHead, Td, Th } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../app-shell';
import { useSession } from '../session';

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
    <AppShell user={user}>
      <PageHeader title={t('heading')} />
      {user?.role === 'admin' && (
        <>
          <Card>
            <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
              <Field label={t('email')} htmlFor="email" className="min-w-64 flex-1">
                <Input id="email" name="email" type="email" required />
              </Field>
              <Field label={t('role')} htmlFor="role" className="w-44">
                <Select id="role" name="role">
                  <option value="worker">{roleName('worker')}</option>
                  <option value="manager">{roleName('manager')}</option>
                </Select>
              </Field>
              <Button type="submit">{t('invite')}</Button>
            </form>
          </Card>
          {message && <Alert>{message}</Alert>}
          {users.length === 0 && !message && <Loading label={t('loading')}><SkeletonRows rows={3} /></Loading>}
          <Table>
            <TableHead>
              <tr>
                <Th>{t('email')}</Th>
                <Th>{t('role')}</Th>
                <Th>{t('state')}</Th>
                <Th><span className="sr-only">{t('actions')}</span></Th>
              </tr>
            </TableHead>
            <TableBody>
              {users.map((u) => (
                <tr key={u.id}>
                  <Td>{u.email}</Td>
                  <Td>{roleName(u.role)}</Td>
                  <Td>
                    <Badge tone={u.active ? 'success' : 'neutral'}>{t(u.active ? 'active' : 'inactive')}</Badge>
                  </Td>
                  <Td className="text-right">
                    {u.role !== 'admin' && (u.active ? (
                      <Button variant="danger" size="sm" onClick={() => window.confirm(t('confirmDeactivate', { email: u.email })) && deactivate(u.id)}>{t('deactivate')}</Button>
                    ) : (
                      <Button variant="secondary" size="sm" onClick={() => invite(u.email, u.role)}>{t('reinvite')}</Button>
                    ))}
                  </Td>
                </tr>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </AppShell>
  );
}

'use client';

import {
  createWorkerReportSchema,
  DESCRIPTION_MAX_LENGTH,
  URGENCIES,
  type Category,
  type CreatedReport,
} from '@cityinsight/shared';
import { LocationPicker, PhotoInput, reportRequest, type Point } from '@cityinsight/ui';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Nav, useSession } from '../session';

const FIELDS = ['categoryId', 'description', 'location', 'observedUrgency', 'actionTaken', 'photo'] as const;
type Result = { kind: 'sent'; id: string } | { kind: 'missing'; fields: string[] } | { kind: 'failed' };

export default function NewReportPage() {
  const user = useSession();
  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: 16 }}>
      <Nav user={user} />
      {user && <WorkerForm />}
    </main>
  );
}

function WorkerForm() {
  const t = useTranslations('form');
  const fieldName = useTranslations('fields');
  const categoryName = useTranslations('categories');
  const urgencyName = useTranslations('urgencies');
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<Point | null>(null);
  const [urgency, setUrgency] = useState('');
  const [actionTaken, setActionTaken] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    fetch('/api/public/categories')
      .then((res) => (res.ok ? (res.json() as Promise<Category[]>) : []))
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const report = createWorkerReportSchema.safeParse({
      categoryId: categoryId ? Number(categoryId) : undefined,
      description,
      location: location ?? undefined,
      observedUrgency: urgency || undefined,
      actionTaken: actionTaken || undefined,
    });
    if (!report.success) {
      return setResult({ kind: 'missing', fields: report.error.issues.map((i) => String(i.path[0])) });
    }
    setSending(true);
    setResult(null);
    try {
      const res = await fetch('/api/reports', reportRequest(report.data, photo));
      if (res.status === 201) setResult({ kind: 'sent', id: ((await res.json()) as CreatedReport).id });
      else if (res.status === 401) router.replace('/login');
      else if (res.status === 413) setResult({ kind: 'missing', fields: ['photo'] });
      else if (res.status === 400) setResult({ kind: 'missing', fields: ((await res.json()) as { fields?: string[] }).fields ?? [] });
      else setResult({ kind: 'failed' });
    } catch {
      setResult({ kind: 'failed' });
    } finally {
      setSending(false);
    }
  }

  function reset() {
    setCategoryId('');
    setDescription('');
    setLocation(null);
    setUrgency('');
    setActionTaken('');
    setPhoto(null);
    setResult(null);
  }

  if (result?.kind === 'sent') {
    return (
      <div role="status">
        <p>{t('sent', { id: result.id })}</p>
        <button type="button" onClick={reset}>{t('another')}</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1>{t('heading')}</h1>
      <p>
        <label htmlFor="category">{t('category')}</label>
        <br />
        <select id="category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">{t('chooseCategory')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{categoryName(c.slug)}</option>
          ))}
        </select>
      </p>
      <p>
        <label htmlFor="description">{t('description')}</label>
        <br />
        <textarea id="description" rows={4} maxLength={DESCRIPTION_MAX_LENGTH} style={{ width: '100%', boxSizing: 'border-box' }}
          value={description} onChange={(e) => setDescription(e.target.value)} />
      </p>
      <p>
        <label htmlFor="urgency">{t('urgency')}</label>
        <br />
        <select id="urgency" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
          <option value="">{t('chooseUrgency')}</option>
          {URGENCIES.map((u) => (
            <option key={u} value={u}>{urgencyName(u)}</option>
          ))}
        </select>
      </p>
      <p>
        <label htmlFor="action">{t('actionTaken')}</label>
        <br />
        <textarea id="action" rows={2} maxLength={DESCRIPTION_MAX_LENGTH} style={{ width: '100%', boxSizing: 'border-box' }}
          value={actionTaken} onChange={(e) => setActionTaken(e.target.value)} />
      </p>
      <LocationPicker value={location} onChange={setLocation} />
      <PhotoInput onChange={setPhoto} />
      {result?.kind === 'missing' && (
        <p role="alert">
          {t('missing', { fields: FIELDS.filter((f) => result.fields.includes(f)).map((f) => fieldName(f)).join(', ') })}
        </p>
      )}
      {result?.kind === 'failed' && <p role="alert">{t('failed')}</p>}
      <p>
        <button type="submit" disabled={sending}>{sending ? t('sending') : t('submit')}</button>
      </p>
    </form>
  );
}

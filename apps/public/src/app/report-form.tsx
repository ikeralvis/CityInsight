'use client';

import { createReportSchema, DESCRIPTION_MAX_LENGTH, type Category, type CreatedReport } from '@cityinsight/shared';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type FormEvent } from 'react';
import { LocationPicker, PhotoInput, reportRequest, type Point } from '@cityinsight/ui';

type Result =
  | { kind: 'sent'; id: string }
  | { kind: 'missing'; fields: string[] }
  | { kind: 'rateLimited' | 'failed' };

const FIELDS = ['categoryId', 'description', 'location', 'email', 'photo'] as const;

export function ReportForm() {
  const t = useTranslations('form');
  const fieldName = useTranslations('fields');
  const categoryName = useTranslations('categories');
  const [categories, setCategories] = useState<Category[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<Point | null>(null);
  const [email, setEmail] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    fetch('/api/public/categories')
      .then(async (res) => {
        if (!res.ok) throw new Error();
        setCategories((await res.json()) as Category[]);
      })
      .catch(() => setUnavailable(true));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const report = createReportSchema.safeParse({
      categoryId: categoryId ? Number(categoryId) : undefined,
      description,
      location: location ?? undefined,
      email: email.trim() || undefined,
    });
    if (!report.success) {
      const fields = [...new Set(report.error.issues.map((i) => String(i.path[0])))];
      return setResult({ kind: 'missing', fields });
    }

    setSending(true);
    setResult(null);
    try {
      const res = await fetch('/api/public/reports', reportRequest(report.data, photo));
      if (res.status === 201) setResult({ kind: 'sent', id: ((await res.json()) as CreatedReport).id });
      else if (res.status === 429) setResult({ kind: 'rateLimited' });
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
    setEmail('');
    setPhoto(null);
    setResult(null);
  }

  if (unavailable) return <p role="alert">{t('noCategories')}</p>;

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
      <p>
        <label htmlFor="category">{t('category')}</label>
        <br />
        <select id="category" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">{t('chooseCategory')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{categoryName(c.slug)}</option>
          ))}
        </select>
      </p>
      <p>
        <label htmlFor="description">{t('description')}</label>
        <br />
        <textarea
          id="description"
          required
          rows={4}
          maxLength={DESCRIPTION_MAX_LENGTH}
          style={{ width: '100%', boxSizing: 'border-box' }}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </p>
      <LocationPicker value={location} onChange={setLocation} />
      <PhotoInput onChange={setPhoto} />
      <p>
        <label htmlFor="email">{t('email')}</label>
        <br />
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </p>
      {result?.kind === 'missing' && (
        <p role="alert">
          {t('missing', { fields: FIELDS.filter((f) => result.fields.includes(f)).map((f) => fieldName(f)).join(', ') })}
        </p>
      )}
      {(result?.kind === 'rateLimited' || result?.kind === 'failed') && <p role="alert">{t(result.kind)}</p>}
      <p>
        <button type="submit" disabled={sending}>{sending ? t('sending') : t('submit')}</button>
      </p>
    </form>
  );
}

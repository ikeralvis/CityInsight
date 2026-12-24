'use client';

import { createReportSchema, DESCRIPTION_MAX_LENGTH, type Category, type CreatedReport } from '@cityinsight/shared';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CategoryIcon } from './category-icon';
import { Alert, Button, Card, Field, Input, LocationPicker, PhotoInput, reportRequest, Textarea, type Point } from '@cityinsight/ui';

type Result =
  | { kind: 'sent'; id: string }
  | { kind: 'missing'; fields: string[] }
  | { kind: 'rateLimited' | 'failed' };

// In page order: the error summary follows it.
const FIELDS = ['categoryId', 'location', 'description', 'photo', 'email'] as const;
type FieldName = (typeof FIELDS)[number];

function Step({ id, number, title, children }: { id: string; number: number; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 border-t border-line pt-6 first:border-0 first:pt-0">
      <h2 id={id} className="flex items-center gap-3 font-display text-xl font-semibold">
        <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-base text-primary">{number}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function ReportForm() {
  const t = useTranslations('form');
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
  const feedback = useRef<HTMLDivElement>(null);

  // Move focus to the outcome, so keyboard and screen reader users get it.
  useEffect(() => {
    if (result) feedback.current?.focus();
  }, [result]);

  const invalid = (field: FieldName) => result?.kind === 'missing' && result.fields.includes(field);
  const described = (field: FieldName) =>
    invalid(field) ? { 'aria-invalid': true, 'aria-describedby': `error-${field}` } : {};
  const errorText = (field: FieldName) =>
    invalid(field) && (
      <p id={`error-${field}`} className="text-sm font-medium text-danger">{t(`errors.${field}`)}</p>
    );

  useEffect(() => {
    fetch('/api/public/categories')
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const list = (await res.json()) as Category[];
        setCategories(list);
        // The home page links here with the kind of problem already chosen.
        const wanted = new URLSearchParams(window.location.search).get('categoria');
        const found = list.find((c) => c.slug === wanted);
        if (found) setCategoryId(String(found.id));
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

  if (unavailable) return <Card><Alert tone="danger">{t('noCategories')}</Alert></Card>;

  if (result?.kind === 'sent') {
    return (
      <Card className="flex flex-col items-start gap-4 shadow-lg">
        <div ref={feedback} tabIndex={-1} role="status" className="flex flex-col gap-2">
          <h2 className="font-display text-2xl font-semibold">{t('sentTitle')}</h2>
          <p className="leading-7">{t('sentNext')}</p>
          <p className="text-sm text-muted">{t('sent', { id: result.id })}</p>
        </div>
        <Button onClick={reset}>{t('another')}</Button>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg sm:p-8">
      <form onSubmit={submit} noValidate className="flex flex-col gap-8">
        {result?.kind === 'missing' && (
          <div ref={feedback} tabIndex={-1}>
            <Alert tone="danger" title={t('missingTitle')}>
              <ul className="list-disc pl-5">
                {FIELDS.filter((f) => result.fields.includes(f)).map((f) => (
                  <li key={f}>
                    <a href={`#field-${f}`} className="inline-flex min-h-7 items-center underline">{t(`errors.${f}`)}</a>
                  </li>
                ))}
              </ul>
            </Alert>
          </div>
        )}

        <Step id="step-what" number={1} title={t('stepWhat')}>
          <fieldset id="field-categoryId" tabIndex={-1} {...described('categoryId')} className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">{t('category')}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {categories.map((c) => (
                <label
                  key={c.id}
                  className="flex min-h-20 cursor-pointer flex-col items-start justify-between gap-2 rounded-card border border-control bg-surface p-3 text-sm font-medium hover:bg-subtle has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
                >
                  <input type="radio" name="category" className="sr-only" value={c.id} checked={categoryId === String(c.id)} onChange={(e) => setCategoryId(e.target.value)} />
                  <CategoryIcon slug={c.slug} />
                  {categoryName(c.slug)}
                </label>
              ))}
            </div>
            {errorText('categoryId')}
          </fieldset>
        </Step>

        <Step id="step-where" number={2} title={t('stepWhere')}>
          <div id="field-location" tabIndex={-1} className="flex flex-col gap-2">
            <LocationPicker value={location} onChange={setLocation} />
            {errorText('location')}
          </div>
        </Step>

        <Step id="step-details" number={3} title={t('stepDetails')}>
          <Field label={t('description')} htmlFor="field-description">
            <Textarea
              id="field-description"
              required
              rows={4}
              maxLength={DESCRIPTION_MAX_LENGTH}
              placeholder={t('descriptionExample')}
              className="text-base"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              {...described('description')}
            />
            {errorText('description')}
          </Field>
          <div id="field-photo" tabIndex={-1}>
            <PhotoInput onChange={setPhoto} />
            {errorText('photo')}
          </div>
          <Field label={t('email')} htmlFor="field-email">
            <Input id="field-email" type="email" autoComplete="email" className="text-base" value={email} onChange={(e) => setEmail(e.target.value)} {...described('email')} />
            {errorText('email')}
          </Field>
          <p className="text-sm text-muted">{t('privacy')}</p>
        </Step>

        {(result?.kind === 'rateLimited' || result?.kind === 'failed') && (
          <div ref={feedback} tabIndex={-1}>
            <Alert tone="danger">{t(result.kind)}</Alert>
          </div>
        )}
        <Button type="submit" disabled={sending} className="min-h-14 text-base">
          {sending ? t('sending') : t('submit')}
        </Button>
      </form>
    </Card>
  );
}

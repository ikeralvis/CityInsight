'use client';

import { PHOTO_MAX_BYTES, PHOTO_TYPES } from '@cityinsight/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

/** Optional photo. Uses the `form` messages of the app that renders it. */
export function PhotoInput({ onChange }: { onChange: (file: File | null) => void }) {
  const t = useTranslations('form');
  const [tooBig, setTooBig] = useState(false);

  return (
    <p className="flex flex-col gap-1.5">
      <label htmlFor="photo" className="text-sm font-medium">{t('photo')}</label>
      <input
        id="photo"
        type="file"
        className="text-sm file:mr-3 file:min-h-9 file:cursor-pointer file:rounded-control file:border file:border-line file:bg-surface file:px-3 file:font-medium"
        accept={PHOTO_TYPES.join(',')}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          const rejected = !!file && file.size > PHOTO_MAX_BYTES;
          setTooBig(rejected);
          if (rejected) event.target.value = '';
          onChange(rejected ? null : file);
        }}
      />
      {tooBig && <span role="alert" className="text-sm text-danger"> {t('photoTooBig')}</span>}
    </p>
  );
}

/** JSON when there is no photo; otherwise multipart with the same JSON in `data`. */
export function reportRequest(report: object, photo: File | null): RequestInit {
  if (!photo) return { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(report) };
  const body = new FormData();
  body.set('data', JSON.stringify(report));
  body.set('photo', photo);
  return { method: 'POST', body };
}

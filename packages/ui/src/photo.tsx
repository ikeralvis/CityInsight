'use client';

import { PHOTO_MAX_BYTES, PHOTO_TYPES } from '@cityinsight/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

/** Optional photo. Uses the `form` messages of the app that renders it. */
export function PhotoInput({ onChange }: { onChange: (file: File | null) => void }) {
  const t = useTranslations('form');
  const [tooBig, setTooBig] = useState(false);

  return (
    <p>
      <label htmlFor="photo">{t('photo')}</label>
      <br />
      <input
        id="photo"
        type="file"
        accept={PHOTO_TYPES.join(',')}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          const rejected = !!file && file.size > PHOTO_MAX_BYTES;
          setTooBig(rejected);
          if (rejected) event.target.value = '';
          onChange(rejected ? null : file);
        }}
      />
      {tooBig && <span role="alert"> {t('photoTooBig')}</span>}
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

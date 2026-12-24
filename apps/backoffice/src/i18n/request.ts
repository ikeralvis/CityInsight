import { getRequestConfig } from 'next-intl/server';

// Only Spanish for now; add a locale by adding a messages file and choosing it here.
export default getRequestConfig(async () => ({
  locale: 'es',
  messages: (await import('../../messages/es.json')).default,
}));

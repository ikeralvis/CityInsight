import { brandColor } from '@cityinsight/ui/brand';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { Bricolage_Grotesque, Inter } from 'next/font/google';
import type { CSSProperties } from 'react';
import 'leaflet/dist/leaflet.css';
import './globals.css';

const body = Inter({ subsets: ['latin'], variable: '--font-body' });
const title = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-title' });

// BRAND_COLOR is read when serving, so one image works for any municipality.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return { title: t('title'), description: t('description') };
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const brand = { '--brand': brandColor(process.env.BRAND_COLOR) } as CSSProperties;
  return (
    <html lang={await getLocale()} className={`${body.variable} ${title.variable}`} style={brand}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}

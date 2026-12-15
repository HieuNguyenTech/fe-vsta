import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site-url';

// The address comes from NEXT_PUBLIC_APP_URL, or from the request when it is not set.
export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await siteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard',
        '/portal',
        '/api/',
        '/*/dang-nhap',
        '/*/login',
        '/*/quen-mat-khau',
        '/*/forgot-password',
        '/*/dat-lai-mat-khau',
        '/*/reset-password',
        '/*/tim-kiem',
        '/*/search',
        '/*/preview/'
      ]
    },
    sitemap: new URL('/sitemap.xml', base).href
  };
}

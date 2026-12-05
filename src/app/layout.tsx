import { InlineScript } from '@/components/inline-script';
import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/components/themes/font.config';
import ThemeProvider from '@/components/themes/theme-provider';
import { isLocale, LOCALE_HEADER } from '@/i18n/config';
import { DEFAULT_SHARE_IMAGE, SITE_NAME } from '@/lib/seo';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import NextTopLoader from 'nextjs-toploader';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import '../styles/globals.css';

// --color-vsta-bg-50 and the dark --background of theme.css
const META_THEME_COLORS = {
  light: '#fcfefd',
  dark: '#0b120d'
};

const TITLE = 'Hiệp hội Thương mại Giống cây trồng Việt Nam (VSTA)';
const DESCRIPTION =
  'Tra cứu giống cây trồng, văn bản pháp luật, tin tức, sự kiện và danh bạ hội viên của VSTA.';

export async function generateMetadata(): Promise<Metadata> {
  return {
    // Link previews need full addresses for the page and its picture.
    metadataBase: await siteUrl(),
    title: { default: TITLE, template: `%s | ${SITE_NAME}` },
    description: DESCRIPTION,
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      siteName: SITE_NAME,
      type: 'website',
      images: [DEFAULT_SHARE_IMAGE]
    },
    twitter: {
      card: 'summary_large_image',
      title: TITLE,
      description: DESCRIPTION,
      images: [DEFAULT_SHARE_IMAGE]
    }
  };
}

/** The configured public address; without one, the address the visitor asked for. */
async function siteUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) return new URL(process.env.NEXT_PUBLIC_APP_URL);
  const list = await headers();
  const first = (name: string) => list.get(name)?.split(',')[0].trim();
  const host = first('x-forwarded-host') || first('host') || 'localhost:3000';
  return new URL(`${first('x-forwarded-proto') || 'http'}://${host}`);
}

export const viewport: Viewport = {
  themeColor: META_THEME_COLORS.light
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Set by the proxy for localized pages and for the dashboard.
  const locale = (await headers()).get(LOCALE_HEADER) ?? undefined;

  return (
    <html
      lang={isLocale(locale) ? locale : 'en'}
      className={fontVariables}
      // Lets Next jump, not glide, when it scrolls on a change of page.
      data-scroll-behavior='smooth'
      suppressHydrationWarning
    >
      <head>
        <InlineScript
          html={`
              try {
                // Set meta theme color
                if (localStorage.theme === 'dark' || (localStorage.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '${META_THEME_COLORS.dark}')
                }
              } catch (_) {}
            `}
        />
      </head>
      <body className='bg-background overflow-x-hidden overscroll-none font-sans antialiased'>
        <NextTopLoader color='var(--primary)' showSpinner={false} />
        <NuqsAdapter>
          <ThemeProvider
            attribute='class'
            defaultTheme='light'
            enableSystem
            disableTransitionOnChange
            enableColorScheme
          >
            <Providers>
              <Toaster />
              {children}
            </Providers>
          </ThemeProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}

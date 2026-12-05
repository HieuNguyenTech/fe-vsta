import { InlineScript } from '@/components/inline-script';
import Providers from '@/components/layout/providers';
import { Toaster } from '@/components/ui/sonner';
import { fontVariables } from '@/components/themes/font.config';
import ThemeProvider from '@/components/themes/theme-provider';
import { isLocale, LOCALE_HEADER } from '@/i18n/config';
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

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_APP_URL
    ? { metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL) }
    : {}),
  title: {
    default: 'Shadcn Dashboard - Next.js Admin Dashboard Template',
    template: '%s | Shadcn Dashboard'
  },
  description:
    'Free, open source admin dashboard starter built with Next.js 16, shadcn/ui, Tailwind CSS, and TypeScript.',
  openGraph: {
    title: 'Shadcn Dashboard - Next.js Admin Dashboard Template',
    description:
      'Free, open source admin dashboard starter built with Next.js 16, shadcn/ui, Tailwind CSS, and TypeScript.',
    siteName: 'Shadcn Dashboard',
    type: 'website',
    images: [
      {
        url: '/shadcn-dashboard.png',
        width: 3200,
        height: 1600,
        alt: 'Shadcn Dashboard overview page'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shadcn Dashboard - Next.js Admin Dashboard Template',
    description:
      'Free, open source admin dashboard starter built with Next.js 16, shadcn/ui, Tailwind CSS, and TypeScript.',
    images: ['/shadcn-dashboard.png']
  }
};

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

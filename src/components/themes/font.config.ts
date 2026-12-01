import { Geist_Mono } from 'next/font/google';

import { beVietnamPro } from '@/features/landing/font';
import { cn } from '@/lib/utils';

const fontMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono'
});

export const fontVariables = cn(beVietnamPro.variable, fontMono.variable);

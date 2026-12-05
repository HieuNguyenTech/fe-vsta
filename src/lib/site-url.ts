// Server only.
import { headers } from 'next/headers';

/** The configured public address; without one, the address the visitor asked for. */
export async function siteUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) return new URL(process.env.NEXT_PUBLIC_APP_URL);
  const list = await headers();
  const first = (name: string) => list.get(name)?.split(',')[0].trim();
  const host = first('x-forwarded-host') || first('host') || 'localhost:3000';
  return new URL(`${first('x-forwarded-proto') || 'http'}://${host}`);
}

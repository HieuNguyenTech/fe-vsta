import { NextResponse, type NextRequest } from 'next/server';
import { listPath, SEARCH_GROUPS, searchGroup } from '@/features/search/server';
import { DEFAULT_LOCALE, isLocale } from '@/i18n/config';
import { searchPath } from '@/i18n/routes';
import { dictionaryOf } from '@/i18n/server';

/** Matches per group: of every group, or of the one the visitor chose. */
const PREVIEW_SIZE = { all: 3, one: 8 };

/** What the search dialog of the website shows while the visitor types. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const search = params.get('q')?.normalize('NFC').trim().slice(0, 100);
  const value = params.get('locale') ?? undefined;
  const locale = isLocale(value) ? value : DEFAULT_LOCALE;
  if (!search) return NextResponse.json({ data: [] });
  const only = SEARCH_GROUPS.find((item) => item === params.get('type'));
  const t = dictionaryOf(locale);

  const data = await Promise.all(
    (only ? [only] : SEARCH_GROUPS).map(async (group) => ({
      group,
      results: await searchGroup(group, {
        search,
        locale,
        t,
        page: 1,
        limit: only ? PREVIEW_SIZE.one : PREVIEW_SIZE.all
      }),
      allHref:
        listPath(group, locale, search) ??
        `${searchPath(locale)}?${new URLSearchParams({ q: search, type: group })}`
    }))
  );
  return NextResponse.json({ data });
}

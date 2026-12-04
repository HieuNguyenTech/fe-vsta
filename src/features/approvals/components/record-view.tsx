'use client';

import { LOCALE_TAGS, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { cn } from '@/lib/utils';
import type { ApprovalType } from '../api/types';

type Kind = 'text' | 'date' | 'image' | 'link' | 'html' | 'list';

/** The fields of each type, in the order they are read. */
const FIELDS: Record<ApprovalType, [name: string, kind: Kind][]> = {
  blog: [
    ['title', 'text'],
    ['description', 'text'],
    ['tags', 'list'],
    ['coverImageUrl', 'image'],
    ['featuredImageUrl', 'image'],
    ['content', 'html']
  ],
  event: [
    ['title', 'text'],
    ['startAt', 'date'],
    ['endAt', 'date'],
    ['venue', 'text'],
    ['city', 'text'],
    ['organizer', 'text'],
    ['fee', 'text'],
    ['description', 'text'],
    ['agenda', 'list'],
    ['coverImageUrl', 'image'],
    ['content', 'html']
  ],
  research: [
    ['title', 'text'],
    ['code', 'text'],
    ['field', 'text'],
    ['leader', 'text'],
    ['hostOrganization', 'text'],
    ['startYear', 'text'],
    ['endYear', 'text'],
    ['objective', 'text'],
    ['contents', 'list'],
    ['progress', 'list'],
    ['pdfUrl', 'link']
  ],
  product: [
    ['name', 'text'],
    ['code', 'text'],
    ['ownerName', 'text'],
    ['categoryName', 'text'],
    ['species', 'text'],
    ['form', 'text'],
    ['author', 'text'],
    ['decisionNumber', 'text'],
    ['issuedOn', 'text'],
    ['growthDuration', 'text'],
    ['averageYield', 'text'],
    ['region', 'text'],
    ['validity', 'text'],
    ['documentName', 'link']
  ],
  branch_join: [
    ['name', 'text'],
    ['scope', 'text'],
    ['description', 'text'],
    ['memberCount', 'text'],
    ['memberName', 'text'],
    ['province', 'text'],
    ['currentBranch', 'text']
  ]
};

/** Short values sit side by side; these, and anything that is not plain text, take a whole row. */
const WIDE = new Set(['title', 'name', 'description', 'scope', 'objective']);

/** A value in the chosen language, as plain text. Rows of an agenda or a progress are joined. */
function readText(value: unknown, lang: Locale): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.map((item) => readText(item, lang)).join(', ');
  if (typeof value !== 'object') return String(value);
  const record = value as Record<string, unknown>;
  if ('vi' in record) return readText(record[lang] || record.vi, lang);
  return [record.year ?? record.time, readText(record.title, lang)].filter(Boolean).join(' – ');
}

function readList(value: unknown, lang: Locale): string[] {
  const local = value && !Array.isArray(value) ? (value as Record<Locale, unknown>)[lang] : value;
  return Array.isArray(local) ? local.map((item) => readText(item, lang)).filter(Boolean) : [];
}

export function RecordView({
  type,
  record,
  lang,
  own = false
}: {
  /** Read by the member who sent it, who has other addresses for their files. */
  own?: boolean;
  type: ApprovalType;
  record: Record<string, unknown>;
  lang: Locale;
}) {
  const { locale, t } = useDashboardI18n();
  const labels: Record<string, string> = t.approvals.recordFields;

  const render = (name: string, kind: Kind) => {
    if (kind === 'list') {
      const items = readList(record[name], lang);
      if (!items.length) return null;
      return (
        <ul className='list-disc pl-5'>
          {items.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      );
    }
    const text =
      name === 'form'
        ? t.varieties.forms[record.form as keyof typeof t.varieties.forms]
        : name === 'validity'
          ? t.varieties.validities[record.validity as keyof typeof t.varieties.validities]
          : readText(record[name], lang);
    if (!text) return null;
    if (kind === 'date') return new Date(text).toLocaleString(LOCALE_TAGS[locale]);
    if (kind === 'image') {
      // An address typed by a member, of any host.
      // oxlint-disable-next-line nextjs/no-img-element
      return <img src={text} alt='' className='max-h-48 rounded-md border' />;
    }
    if (kind === 'link') {
      const href =
        name === 'documentName'
          ? `/api/backend/${own ? 'member-portal/products' : 'products/manage'}/${String(record.id)}/document?inline=1`
          : text;
      return (
        <a href={href} target='_blank' rel='noreferrer' className='break-all underline'>
          {text}
        </a>
      );
    }
    if (kind === 'html') {
      return (
        // Written by a member: shown in a frame where no script or form can run.
        <iframe
          sandbox=''
          title={labels[name]}
          srcDoc={`<meta charset="utf-8"><style>body{font-family:system-ui;margin:12px}img,video{max-width:100%}</style>${text}`}
          className='h-96 w-full rounded-md border bg-white'
        />
      );
    }
    return <p className='whitespace-pre-line'>{text}</p>;
  };

  return (
    <dl className='grid gap-x-4 gap-y-4 rounded-xl border p-4 text-sm sm:grid-cols-2'>
      {FIELDS[type].map(([name, kind]) => {
        const content = render(name, kind);
        if (!content) return null;
        const wide = WIDE.has(name) || !(kind === 'text' || kind === 'date');
        return (
          <div key={name} className={cn('min-w-0 space-y-1', wide && 'sm:col-span-2')}>
            <dt className='text-muted-foreground text-xs'>{labels[name]}</dt>
            <dd className='font-medium wrap-anywhere'>{content}</dd>
          </div>
        );
      })}
    </dl>
  );
}

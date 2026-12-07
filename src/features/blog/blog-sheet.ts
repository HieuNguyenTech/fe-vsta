import type { ImportPreview } from '@/components/import-dialog';
import { downloadFile } from '@/lib/csv';
import {
  findCode,
  normalize,
  readSheet,
  sheetExport,
  sheetTemplate,
  type SheetColumn,
  type SheetSpec
} from '@/lib/sheet-import';
import type { BlogCategory, BlogPost, BlogPostImportPayload, BlogPostStatus } from './api/types';
import { slugify } from './utils/slugify';

type Text =
  | 'title'
  | 'slug'
  | 'description'
  | 'content'
  | 'tags'
  | 'seoTitle'
  | 'seoDescription'
  | 'seoKeywords';
type Column = 'category' | 'status' | 'coverImageUrl' | `${Text}Vi` | `${Text}En`;

export const STATUS_LABELS: Record<BlogPostStatus, string> = {
  draft: 'Bản nháp',
  published: 'Đã xuất bản'
};

export const MAX_IMPORT_ROWS = 200;
/** A cell of Excel holds at most 32767 characters. */
const MAX_CELL = 32767;

/** The text columns, the same for each language. */
const TEXTS: { key: Text; header: string; english: string; hint: string; width: number }[] = [
  { key: 'title', header: 'Tiêu đề', english: 'Title', hint: 'Tối đa 200 ký tự.', width: 36 },
  {
    key: 'slug',
    header: 'Đường dẫn',
    english: 'Slug',
    hint: 'Để trống = tạo từ tiêu đề. Chữ thường, số, dấu gạch ngang.',
    width: 28
  },
  {
    key: 'description',
    header: 'Mô tả ngắn',
    english: 'Description',
    hint: 'Tối đa 500 ký tự.',
    width: 40
  },
  {
    key: 'content',
    header: 'Nội dung',
    english: 'Content',
    hint: 'Văn bản hoặc HTML. Mỗi đoạn xuống dòng thành một đoạn văn.',
    width: 60
  },
  {
    key: 'tags',
    header: 'Thẻ',
    english: 'Tags',
    hint: 'Ngăn cách bằng dấu chấm phẩy (;). Tối đa 30 thẻ.',
    width: 24
  },
  {
    key: 'seoTitle',
    header: 'Tiêu đề SEO',
    english: 'SEO title',
    hint: 'Tối đa 200 ký tự.',
    width: 30
  },
  {
    key: 'seoDescription',
    header: 'Mô tả SEO',
    english: 'SEO description',
    hint: 'Tối đa 500 ký tự.',
    width: 36
  },
  {
    key: 'seoKeywords',
    header: 'Từ khóa SEO',
    english: 'SEO keywords',
    hint: 'Ngăn cách bằng dấu chấm phẩy (;).',
    width: 24
  }
];

function textColumns(lang: 'Vi' | 'En'): SheetColumn<Column>[] {
  const suffix = lang === 'Vi' ? 'VI' : 'EN';
  return TEXTS.map((text) => ({
    key: `${text.key}${lang}` as Column,
    header: `${text.header} (${suffix})`,
    english: `${text.english} ${suffix}`,
    hint:
      text.key === 'title' && lang === 'Vi'
        ? `(*) Bắt buộc — ${text.hint}`
        : text.key === 'title'
          ? `Để trống = dùng tiêu đề tiếng Việt. ${text.hint}`
          : text.hint,
    width: text.width,
    required: text.key === 'title' && lang === 'Vi'
  }));
}

function spec(categories: BlogCategory[]): SheetSpec<Column> {
  return {
    sheetName: 'Bài viết',
    groups: [
      ['THÔNG TIN CHUNG', 3],
      ['TIẾNG VIỆT', TEXTS.length],
      ['TIẾNG ANH', TEXTS.length]
    ],
    columns: [
      {
        key: 'category',
        header: 'Danh mục',
        english: 'Category',
        hint: '(*) Bắt buộc — Chọn trong danh sách danh mục.',
        width: 24,
        required: true,
        options: categories.map((category) => category.name.vi)
      },
      {
        key: 'status',
        header: 'Trạng thái',
        english: 'Status',
        hint: 'Chọn trong danh sách. Để trống = Bản nháp.',
        width: 16,
        options: Object.values(STATUS_LABELS)
      },
      {
        key: 'coverImageUrl',
        header: 'Ảnh bìa (URL)',
        english: 'Cover image URL',
        hint: 'Địa chỉ ảnh bắt đầu bằng http:// hoặc https://.',
        width: 30
      },
      ...textColumns('Vi'),
      ...textColumns('En')
    ],
    example: {
      category: categories[0]?.name.vi ?? 'Tin tức',
      status: STATUS_LABELS.draft,
      coverImageUrl: 'https://example.com/anh-bia.jpg',
      titleVi: 'Ví dụ: Hội thảo giống cây trồng 2025',
      slugVi: '',
      descriptionVi: 'Tóm tắt nội dung bài viết.',
      contentVi: 'Đoạn mở đầu của bài viết.',
      tagsVi: 'hội thảo; giống lúa',
      seoTitleVi: '',
      seoDescriptionVi: '',
      seoKeywordsVi: '',
      titleEn: 'Example: Seed conference 2025',
      slugEn: '',
      descriptionEn: '',
      contentEn: '',
      tagsEn: '',
      seoTitleEn: '',
      seoDescriptionEn: '',
      seoKeywordsEn: ''
    },
    guideTitle: 'HƯỚNG DẪN NHẬP BÀI VIẾT',
    guide: [
      {
        title: 'Danh mục:',
        lines: categories.length
          ? categories.map((category) => category.name.vi)
          : ['Chưa có danh mục: hãy tạo danh mục trước khi nhập']
      },
      { title: 'Trạng thái:', lines: Object.values(STATUS_LABELS) },
      {
        title: 'Lưu ý:',
        lines: [
          'Đường dẫn để trống sẽ được tạo từ tiêu đề; đường dẫn đã có bài viết khác dùng sẽ báo lỗi',
          'Tiêu đề tiếng Anh để trống sẽ dùng tiêu đề tiếng Việt',
          'Nội dung dạng văn bản: mỗi dòng thành một đoạn văn; có thể dán HTML',
          'Bài viết liên quan và ảnh nổi bật thêm sau trong trang sửa bài',
          `Mỗi lần nhập tối đa ${MAX_IMPORT_ROWS} bài viết`
        ]
      }
    ]
  };
}

export function downloadBlogTemplate(categories: BlogCategory[]) {
  downloadFile(sheetTemplate(spec(categories)), 'mau-nhap-bai-viet.xlsx');
}

const list = (words: string[]) => words.join('; ');
const cell = (text: string) => (text.length > MAX_CELL ? text.slice(0, MAX_CELL) : text);

/** The posts in the layout of the template, so the file can be imported again. */
export function blogPostsWorkbook(posts: BlogPost[], categories: BlogCategory[]) {
  const names = new Map(categories.map((category) => [category.id, category.name.vi]));
  const texts = (post: BlogPost, lang: 'vi' | 'en') => [
    post.title[lang],
    post.slug[lang],
    post.description[lang],
    cell(post.content[lang]),
    list(post.tags[lang]),
    post.seoTitle[lang],
    post.seoDescription[lang],
    list(post.seoKeywords[lang])
  ];
  return sheetExport(
    spec(categories),
    posts.map((post) => [
      names.get(post.categoryId) ?? '',
      STATUS_LABELS[post.status],
      post.coverImageUrl,
      ...texts(post, 'vi'),
      ...texts(post, 'en'),
      new Date(post.createdAt).toLocaleDateString('vi-VN'),
      new Date(post.updatedAt).toLocaleDateString('vi-VN')
    ]),
    [
      { header: 'Ngày tạo', english: 'Created at', width: 14 },
      { header: 'Cập nhật', english: 'Updated at', width: 14 }
    ],
    'THỜI GIAN'
  );
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const URL_PATTERN = /^https?:\/\/\S+$/i;
const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Plain text becomes one paragraph per line; HTML is kept as written. */
function toHtml(text: string) {
  if (!text || /<\/?[a-z][\s\S]*>/i.test(text)) return text;
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

const words = (text: string) => [
  ...new Set(
    text
      .split(/[;\n]/)
      .map((word) => word.trim())
      .filter(Boolean)
  )
];

/** Reads an .xlsx or .csv file into posts, each checked, for the preview. */
export async function readBlogFile(
  file: File,
  categories: BlogCategory[]
): Promise<ImportPreview<BlogPostImportPayload>> {
  const result = await readSheet(spec(categories), file);
  if ('headerError' in result) return result;

  const byName = new Map(
    categories.flatMap((category) => [
      [normalize(category.name.vi), category.id],
      [normalize(category.name.en), category.id]
    ])
  );

  const rows = result.rows.map(({ line, get }) => {
    const errors: string[] = [];
    const check = (ok: boolean, message: string) => ok || errors.push(message);

    const categoryText = get('category');
    const categoryId = byName.get(normalize(categoryText));
    if (!categoryText) errors.push('Thiếu danh mục');
    else check(!!categoryId, `Danh mục không tồn tại: "${categoryText}"`);

    const statusText = get('status');
    const status = statusText ? findCode(STATUS_LABELS, statusText) : 'draft';
    check(!!status, `Trạng thái không hợp lệ: "${statusText}"`);

    const cover = get('coverImageUrl');
    check(!cover || URL_PATTERN.test(cover), 'Ảnh bìa phải là địa chỉ http(s)');

    const titleVi = get('titleVi');
    const titleEn = get('titleEn') || titleVi;
    if (!titleVi) errors.push('Thiếu tiêu đề tiếng Việt');

    const localized = (lang: 'Vi' | 'En', key: Text, max: number, label: string) => {
      const value = get(`${key}${lang}` as Column);
      check(value.length <= max, `${label} (${lang.toUpperCase()}) quá ${max} ký tự`);
      return value;
    };
    const slug = (lang: 'Vi' | 'En', title: string) => {
      const value = get(`slug${lang}` as Column) || slugify(title);
      check(
        !value || SLUG.test(value),
        `Đường dẫn (${lang.toUpperCase()}) chỉ gồm chữ thường, số và dấu gạch ngang`
      );
      return value;
    };
    const tagList = (lang: 'Vi' | 'En', key: 'tags' | 'seoKeywords', label: string) => {
      const value = words(get(`${key}${lang}` as Column));
      check(value.length <= 30, `${label} (${lang.toUpperCase()}) tối đa 30`);
      check(
        value.every((word) => word.length <= 100),
        `${label} (${lang.toUpperCase()}) mỗi mục tối đa 100 ký tự`
      );
      return value;
    };

    check(titleVi.length <= 200 && titleEn.length <= 200, 'Tiêu đề quá 200 ký tự');
    const item: BlogPostImportPayload = {
      categoryId: categoryId ?? '',
      status: status ?? 'draft',
      title: { vi: titleVi, en: titleEn },
      slug: { vi: slug('Vi', titleVi), en: slug('En', titleEn) },
      description: {
        vi: localized('Vi', 'description', 500, 'Mô tả'),
        en: localized('En', 'description', 500, 'Mô tả')
      },
      content: { vi: toHtml(get('contentVi')), en: toHtml(get('contentEn')) },
      tags: { vi: tagList('Vi', 'tags', 'Thẻ'), en: tagList('En', 'tags', 'Thẻ') },
      coverImageUrl: cover,
      seoTitle: {
        vi: localized('Vi', 'seoTitle', 200, 'Tiêu đề SEO'),
        en: localized('En', 'seoTitle', 200, 'Tiêu đề SEO')
      },
      seoDescription: {
        vi: localized('Vi', 'seoDescription', 500, 'Mô tả SEO'),
        en: localized('En', 'seoDescription', 500, 'Mô tả SEO')
      },
      seoKeywords: {
        vi: tagList('Vi', 'seoKeywords', 'Từ khóa SEO'),
        en: tagList('En', 'seoKeywords', 'Từ khóa SEO')
      }
    };
    return { line, errors, item };
  });

  // A slug is unique in each language: only the first post with it would be added.
  for (const lang of ['vi', 'en'] as const) {
    const seen = new Set<string>();
    for (const row of rows) {
      const slug = row.item.slug[lang];
      if (!slug) continue;
      if (seen.has(slug))
        row.errors.push(`Đường dẫn (${lang.toUpperCase()}) trùng với một dòng phía trên`);
      seen.add(slug);
    }
  }
  return { rows };
}

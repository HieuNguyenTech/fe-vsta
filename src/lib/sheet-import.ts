import { parseCsv } from '@/lib/csv';
import { columnName, readXlsx, writeXlsx, XlsxStyle, type XlsxSheet } from '@/lib/xlsx';

/** One column of an import sheet. */
export type SheetColumn<K extends string> = {
  key: K;
  header: string;
  english: string;
  /** The note under the header, in row 3 of the template. */
  hint: string;
  width: number;
  required?: boolean;
  /** Kept as text, so Excel does not drop the leading 0 of a phone number. */
  text?: boolean;
  /** The values offered in a drop-down list. */
  options?: string[];
};

/** An import sheet: its columns, grouped in the first row, an example, and a guide. */
export type SheetSpec<K extends string> = {
  sheetName: string;
  /** A title and how many columns it spans, in order. */
  groups: [string, number][];
  columns: SheetColumn<K>[];
  /** The example row of the template; the import skips it. */
  example: Record<K, string>;
  /** The title of the guide sheet, then its sections. */
  guideTitle: string;
  guide: { title: string; lines: string[] }[];
};

const LISTS_NAME = 'Danh mục';
/** Rows of the template that get the drop-down lists. */
const DATA_ROWS = 1000;

/** Lowercase, without accents or symbols, so `Loại hội viên` and `loai hoi vien` match. */
export function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
}

/** Finds the code of a value given as a code or as its label. */
export function findCode<T extends string>(
  labels: Record<T, string>,
  value: string
): T | undefined {
  const wanted = normalize(value);
  return (Object.keys(labels) as T[]).find(
    (code) => normalize(code) === wanted || normalize(labels[code]) === wanted
  );
}

type Extra = { header: string; english: string; width: number };

function headerRows<K extends string>(spec: SheetSpec<K>, extra: Extra[], extraGroup: string) {
  const groups: XlsxSheet['rows'][number]['cells'] = [];
  let at = 0;
  const all: [string, number][] = [
    ...spec.groups,
    ...(extra.length ? [[extraGroup, extra.length] as [string, number]] : [])
  ];
  for (const [title, span] of all) {
    for (let i = 0; i < span; i++)
      groups[at + i] = { value: i ? '' : title, style: XlsxStyle.GroupHeader };
    at += span;
  }
  const names = [
    ...spec.columns.map((column) => ({
      value: `${column.header}${column.required ? ' (*)' : ''}\n(${column.english})`,
      style: column.required ? XlsxStyle.RequiredHeader : XlsxStyle.Header
    })),
    ...extra.map((column) => ({
      value: `${column.header}\n(${column.english})`,
      style: XlsxStyle.Header
    }))
  ];
  const merges: string[] = [];
  at = 0;
  for (const [, span] of all) {
    if (span > 1) merges.push(`${columnName(at)}1:${columnName(at + span - 1)}1`);
    at += span;
  }
  return {
    rows: [
      { height: 22, cells: groups },
      { height: 34, cells: names }
    ],
    merges
  };
}

const columnFormats = (columns: { width: number; text?: boolean }[]) =>
  columns.map((column) => ({
    width: column.width,
    style: column.text ? XlsxStyle.Text : undefined
  }));

/** The template: headers, a note per column, an example, then a guide and the lists. */
export function sheetTemplate<K extends string>(spec: SheetSpec<K>) {
  const header = headerRows(spec, [], '');
  const listed = spec.columns
    .map((column, index) => ({ column, index }))
    .filter(({ column }) => column.options?.length);

  const main: XlsxSheet = {
    name: spec.sheetName,
    columns: columnFormats(spec.columns),
    frozenRows: 2,
    merges: header.merges,
    rows: [
      ...header.rows,
      {
        height: 42,
        cells: spec.columns.map((column) => ({ value: column.hint, style: XlsxStyle.Hint }))
      },
      {
        height: 18,
        cells: spec.columns.map((column) => ({
          value: spec.example[column.key],
          style: XlsxStyle.Example
        }))
      }
    ],
    lists: listed.map(({ column, index }, i) => ({
      range: `${columnName(index)}5:${columnName(index)}${4 + DATA_ROWS}`,
      formula: `'${LISTS_NAME}'!$${columnName(i)}$2:$${columnName(i)}$${column.options!.length + 1}`
    }))
  };

  const line = (value: string, style: number = XlsxStyle.Guide) => ({
    height: 18,
    cells: [{ value, style }]
  });
  const guide: XlsxSheet = {
    name: 'Hướng dẫn',
    columns: [{ width: 90 }],
    rows: [
      { height: 24, cells: [{ value: spec.guideTitle, style: XlsxStyle.GuideTitle }] },
      line(''),
      line(`Cấu trúc file (sheet '${spec.sheetName}'):`, XlsxStyle.GuideSection),
      line('• Dòng 1: nhóm cột | Dòng 2: tên cột | Dòng 3: ghi chú từng cột'),
      line('• Dòng 4: dòng ví dụ (được bỏ qua khi nhập)'),
      line('• Dòng 5 trở đi: dữ liệu thật — mỗi dòng một bản ghi'),
      line('• Cột tô vàng có dấu (*) là bắt buộc'),
      line('• Không đổi tên, thứ tự các cột ở dòng 2'),
      ...spec.guide.flatMap((section) => [
        line(''),
        line(section.title, XlsxStyle.GuideSection),
        ...section.lines.map((text) => line(`• ${text}`))
      ])
    ]
  };

  const sheets = [main, guide];
  if (listed.length) {
    const longest = Math.max(...listed.map(({ column }) => column.options!.length));
    sheets.push({
      name: LISTS_NAME,
      hidden: true,
      columns: listed.map(() => ({ width: 30 })),
      rows: [
        { cells: listed.map(({ column }) => ({ value: column.header })) },
        ...Array.from({ length: longest }, (_, i) => ({
          cells: listed.map(({ column }) => {
            const value = column.options![i];
            return value === undefined ? undefined : { value };
          })
        }))
      ]
    });
  }
  return writeXlsx(sheets);
}

/**
 * Records in the layout of the template, so the file can be imported again. `rows` hold the
 * values of the columns, then of `extra`.
 */
export function sheetExport<K extends string>(
  spec: SheetSpec<K>,
  rows: (string | number | undefined)[][],
  extra: Extra[] = [],
  extraGroup = 'QUẢN LÝ'
) {
  const header = headerRows(spec, extra, extraGroup);
  return writeXlsx([
    {
      name: spec.sheetName,
      columns: [...columnFormats(spec.columns), ...extra.map(({ width }) => ({ width }))],
      frozenRows: 2,
      merges: header.merges,
      rows: [
        ...header.rows,
        ...rows.map((values) => ({
          cells: values.map((value) => ({ value: value ?? '', style: XlsxStyle.Cell }))
        }))
      ]
    }
  ]);
}

/** One row of the file, with its line in the sheet and a reader of its cells. */
export type SheetRow<K extends string> = { line: number; get: (key: K) => string };

/** The header of a cell: its first line, without `(*)` or the English name. */
const headerKey = (text: string) => normalize(text.split('\n')[0].replace(/\(\*\)/g, ''));

/**
 * Reads an .xlsx or .csv file. The header row may be the first (CSV) or the second (template);
 * the notes and the example of the template are skipped, like empty rows.
 */
export async function readSheet<K extends string>(
  spec: SheetSpec<K>,
  file: File
): Promise<{ rows: SheetRow<K>[] } | { headerError: string }> {
  const isCsv = file.name.toLowerCase().endsWith('.csv');
  const grid = isCsv ? parseCsv(await file.text()) : await readXlsx(file);
  const required = spec.columns.filter((column) => column.required);
  const matches = (key: string, column: SheetColumn<K>) =>
    key === normalize(column.header) || key === normalize(column.key);

  const headerIndex = grid.slice(0, 10).findIndex((cells) => {
    const keys = cells.map(headerKey);
    return required.every((column) => keys.some((key) => matches(key, column)));
  });
  if (headerIndex < 0) return { headerError: required.map((column) => column.header).join(', ') };

  const keys = grid[headerIndex].map(headerKey);
  const position = new Map(
    spec.columns.map((column) => [column.key, keys.findIndex((key) => matches(key, column))])
  );
  const hints = spec.columns.map((column) => column.hint);
  const example = spec.columns.map((column) => spec.example[column.key]);

  const rows: SheetRow<K>[] = [];
  grid.slice(headerIndex + 1).forEach((cells, i) => {
    const get = (key: K) => {
      const index = position.get(key)!;
      return index < 0 ? '' : (cells[index] ?? '').trim();
    };
    if (!cells.some((value) => value?.trim())) return;
    const values = spec.columns.map((column) => get(column.key));
    const same = (expected: string[]) =>
      values.every((value, index) => !value || value === expected[index]);
    if (same(hints) || same(example)) return;
    rows.push({ line: headerIndex + i + 2, get });
  });
  return { rows };
}

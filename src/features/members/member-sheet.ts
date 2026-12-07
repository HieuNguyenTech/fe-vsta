import { downloadFile } from '@/lib/csv';
import {
  findCode,
  readSheet,
  sheetExport,
  sheetTemplate,
  type SheetColumn,
  type SheetSpec
} from '@/lib/sheet-import';
import type { ImportPreview } from '@/components/import-dialog';
import type { ApplicantType, Member, MemberField, MemberPayload } from './api/types';

type Column = keyof Pick<
  MemberPayload,
  | 'applicantType'
  | 'name'
  | 'taxCode'
  | 'email'
  | 'phone'
  | 'province'
  | 'field'
  | 'introduction'
  | 'joinedYear'
>;

export const TYPE_LABELS: Record<ApplicantType, string> = {
  organization: 'Tổ chức / doanh nghiệp',
  individual: 'Cá nhân'
};

export const FIELD_LABELS: Record<MemberField, string> = {
  breeding: 'Nghiên cứu, chọn tạo giống',
  production: 'Sản xuất giống',
  trading: 'Kinh doanh giống',
  trade: 'Xuất nhập khẩu giống',
  other: 'Khác'
};

const STATUS_LABELS: Record<string, string> = { approved: 'Đã duyệt' };

export const MAX_IMPORT_ROWS = 500;

const COLUMNS: SheetColumn<Column>[] = [
  {
    key: 'applicantType',
    header: 'Loại hội viên',
    english: 'Member type',
    hint: 'Chọn trong danh sách. Để trống = Tổ chức / doanh nghiệp.',
    width: 24,
    options: Object.values(TYPE_LABELS)
  },
  {
    key: 'name',
    header: 'Tên tổ chức / Họ tên',
    english: 'Name',
    hint: '(*) Bắt buộc — Tên doanh nghiệp hoặc họ tên cá nhân. Tối đa 200 ký tự.',
    width: 34,
    required: true
  },
  {
    key: 'taxCode',
    header: 'Mã số thuế',
    english: 'Tax code',
    hint: 'Chỉ dùng cho tổ chức.',
    width: 16,
    text: true
  },
  {
    key: 'email',
    header: 'Email',
    english: 'Email',
    hint: '(*) Bắt buộc — Dùng làm tên đăng nhập. Không trùng hội viên khác.',
    width: 28,
    required: true,
    text: true
  },
  {
    key: 'phone',
    header: 'Số điện thoại',
    english: 'Phone',
    hint: '(*) Bắt buộc — Tối đa 30 ký tự.',
    width: 16,
    required: true,
    text: true
  },
  {
    key: 'province',
    header: 'Tỉnh / Thành phố',
    english: 'Province',
    hint: 'Ví dụ: Hà Nội.',
    width: 18
  },
  {
    key: 'field',
    header: 'Lĩnh vực',
    english: 'Field',
    hint: 'Chọn trong danh sách.',
    width: 28,
    options: Object.values(FIELD_LABELS)
  },
  {
    key: 'introduction',
    header: 'Giới thiệu',
    english: 'Introduction',
    hint: 'Tối đa 5000 ký tự.',
    width: 40
  },
  {
    key: 'joinedYear',
    header: 'Năm gia nhập',
    english: 'Joined year',
    hint: 'Năm 4 chữ số. Để trống = năm duyệt.',
    width: 14
  }
];

const SPEC: SheetSpec<Column> = {
  sheetName: 'Hội viên',
  groups: [
    ['THÔNG TIN HỘI VIÊN', 3],
    ['LIÊN HỆ', 3],
    ['HOẠT ĐỘNG', 3]
  ],
  columns: COLUMNS,
  example: {
    applicantType: TYPE_LABELS.organization,
    name: 'Công ty TNHH Giống cây trồng ABC',
    taxCode: '0101234567',
    email: 'vidu@abc.vn',
    phone: '0901234567',
    province: 'Hà Nội',
    field: FIELD_LABELS.trading,
    introduction: 'Chuyên kinh doanh giống lúa, ngô chất lượng cao.',
    joinedYear: '2024'
  },
  guideTitle: 'HƯỚNG DẪN NHẬP HỘI VIÊN',
  guide: [
    { title: 'Loại hội viên:', lines: Object.values(TYPE_LABELS) },
    { title: 'Lĩnh vực:', lines: Object.values(FIELD_LABELS) },
    {
      title: 'Lưu ý:',
      lines: [
        'Hội viên được duyệt ngay và mở tài khoản',
        'Email đã thuộc về một hội viên sẽ bị bỏ qua',
        'Trong một file, mỗi email chỉ ghi một lần',
        `Mỗi lần nhập tối đa ${MAX_IMPORT_ROWS} hội viên`
      ]
    }
  ]
};

export function downloadMemberTemplate() {
  downloadFile(sheetTemplate(SPEC), 'mau-nhap-hoi-vien.xlsx');
}

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleDateString('vi-VN') : '';
}

/** The members in the layout of the template, so the file can be imported again. */
export function membersWorkbook(members: Member[]) {
  return sheetExport(
    SPEC,
    members.map((member) => [
      TYPE_LABELS[member.applicantType],
      member.name,
      member.taxCode,
      member.email,
      member.phone,
      member.province,
      member.field ? FIELD_LABELS[member.field] : '',
      member.introduction,
      member.joinedYear,
      STATUS_LABELS[member.status] ?? member.status,
      member.branches?.join('; '),
      formatDate(member.approvedAt),
      formatDate(member.createdAt)
    ]),
    [
      { header: 'Trạng thái', english: 'Status', width: 14 },
      { header: 'Chi hội', english: 'Branches', width: 28 },
      { header: 'Ngày duyệt', english: 'Approved at', width: 14 },
      { header: 'Ngày tạo', english: 'Created at', width: 14 }
    ]
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads an .xlsx or .csv file into members, each checked, for the preview. */
export async function readMemberFile(file: File): Promise<ImportPreview<MemberPayload>> {
  const result = await readSheet(SPEC, file);
  if ('headerError' in result) return result;

  const rows = result.rows.map(({ line, get }) => {
    const errors: string[] = [];
    for (const column of COLUMNS)
      if (column.required && !get(column.key)) errors.push(`Thiếu ${column.header.toLowerCase()}`);

    const typeText = get('applicantType');
    const type = typeText ? findCode(TYPE_LABELS, typeText) : 'organization';
    if (!type) errors.push(`Loại hội viên không hợp lệ: "${typeText}"`);
    const fieldText = get('field');
    const field = fieldText ? findCode(FIELD_LABELS, fieldText) : undefined;
    if (fieldText && !field) errors.push(`Lĩnh vực không hợp lệ: "${fieldText}"`);
    const email = get('email');
    if (email && !EMAIL.test(email)) errors.push('Email không hợp lệ');
    const year = get('joinedYear');
    if (year && !/^\d{4}$/.test(year)) errors.push('Năm gia nhập phải có 4 chữ số');

    return {
      line,
      errors,
      item: {
        applicantType: type ?? 'organization',
        name: get('name'),
        taxCode: get('taxCode') || undefined,
        email,
        phone: get('phone'),
        province: get('province') || undefined,
        field,
        introduction: get('introduction') || undefined,
        joinedYear: year && /^\d{4}$/.test(year) ? Number(year) : undefined
      } satisfies MemberPayload
    };
  });

  // The same email twice in the file: only the first would be added.
  const seen = new Set<string>();
  for (const row of rows) {
    const email = row.item.email.toLowerCase();
    if (!email) continue;
    if (seen.has(email)) row.errors.push('Email trùng với một dòng phía trên');
    seen.add(email);
  }
  return { rows };
}

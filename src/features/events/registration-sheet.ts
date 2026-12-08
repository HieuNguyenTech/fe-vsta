import { writeXlsx, XlsxStyle } from '@/lib/xlsx';
import type { RegistrationStatus, RegistrationWithEvent } from './api/types';

const STATUS_LABELS: Record<RegistrationStatus, string> = {
  registered: 'Đã đăng ký',
  cancelled: 'Đã huỷ'
};

const COLUMNS: { header: string; width: number }[] = [
  { header: 'STT', width: 6 },
  { header: 'Họ và tên', width: 28 },
  { header: 'Đơn vị', width: 32 },
  { header: 'Email', width: 32 },
  { header: 'Số người', width: 10 },
  { header: 'Trạng thái', width: 14 },
  { header: 'Sự kiện', width: 44 },
  { header: 'Thời gian sự kiện', width: 18 },
  { header: 'Ngày đăng ký', width: 18 }
];

const vietnamTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'short'
});

/** The registrations as an .xlsx file, one row each, in Vietnamese. */
export function registrationsWorkbook(registrations: RegistrationWithEvent[]) {
  return writeXlsx([
    {
      name: 'Đăng ký tham dự',
      columns: COLUMNS.map(({ width }) => ({ width })),
      frozenRows: 1,
      rows: [
        {
          height: 24,
          cells: COLUMNS.map(({ header }) => ({ value: header, style: XlsxStyle.Header }))
        },
        ...registrations.map((registration, index) => ({
          cells: [
            index + 1,
            registration.name,
            registration.organization,
            registration.email,
            registration.attendees,
            STATUS_LABELS[registration.status],
            registration.event ? registration.event.title.vi || registration.event.title.en : '',
            registration.event ? vietnamTime.format(new Date(registration.event.startAt)) : '',
            vietnamTime.format(new Date(registration.createdAt))
          ].map((value) => ({ value, style: XlsxStyle.Cell }))
        }))
      ]
    }
  ]);
}

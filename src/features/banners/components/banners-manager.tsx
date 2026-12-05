'use client';

import { BannerFormDialogTrigger } from './banner-form-dialog';
import { BannersTable } from './banners-table';

export function BannersManager() {
  return (
    <div className='space-y-4'>
      <div className='flex justify-end'>
        <BannerFormDialogTrigger />
      </div>
      <BannersTable />
    </div>
  );
}

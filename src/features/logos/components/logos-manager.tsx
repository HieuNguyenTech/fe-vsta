'use client';

import { LogoFormSheetTrigger } from './logo-form-sheet';
import { LogosTable } from './logos-table';

export function LogosManager() {
  return (
    <div className='space-y-4'>
      <div className='flex justify-end'>
        <LogoFormSheetTrigger />
      </div>
      <LogosTable />
    </div>
  );
}

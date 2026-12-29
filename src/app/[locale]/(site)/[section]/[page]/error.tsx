'use client';

import { useEffect } from 'react';

export default function PublicPageError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Public page render failed', error);
  }, [error]);

  return (
    <main className='mx-auto flex min-h-[40vh] max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center'>
      <h1 className='text-xl font-semibold'>Không thể tải dữ liệu</h1>
      <p className='text-sm text-muted-foreground'>Vui lòng thử lại sau ít giây.</p>
      <button
        type='button'
        onClick={() => reset()}
        className='rounded-md bg-vsta-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-vsta-primary-800'
      >
        Thử lại
      </button>
    </main>
  );
}

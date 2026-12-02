'use client';

import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export type PageSizeOption = {
  value: number;
  label: string;
  /** Address that lists this many per page, for a server-rendered list. */
  href?: string;
};

/** Changes how many items a page lists. */
export function PageSizeSelect({
  options,
  value,
  label,
  onChange
}: {
  options: PageSizeOption[];
  value: number;
  label: string;
  /** For a list kept in the browser; without it the option's `href` is opened. */
  onChange?: (size: number) => void;
}) {
  const router = useRouter();

  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => {
        const size = Number(event.target.value);
        if (onChange) onChange(size);
        else {
          const href = options.find((option) => option.value === size)?.href;
          if (href) router.push(href);
        }
      }}
      className={cn(
        'h-9 rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-100 px-2.5 text-[13px] text-vsta-fg-900',
        'focus-visible:ring-2 focus-visible:ring-vsta-primary-500 focus-visible:outline-none'
      )}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

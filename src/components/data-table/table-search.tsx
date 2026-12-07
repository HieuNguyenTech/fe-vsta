'use client';

import { Icons } from '@/components/icons';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** The backend rejects a longer search. */
export const MAX_SEARCH_LENGTH = 100;

interface TableSearchProps {
  value: string;
  onChange: (value: string) => void;
  /** Placeholder and accessible name. */
  placeholder: string;
  maxLength?: number;
  className?: string;
}

/** The search box above every dashboard table. */
export function TableSearch({
  value,
  onChange,
  placeholder,
  maxLength = MAX_SEARCH_LENGTH,
  className
}: TableSearchProps) {
  return (
    <div className={cn('relative w-full sm:max-w-xs', className)}>
      <Icons.search
        aria-hidden
        className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2'
      />
      <Input
        type='search'
        aria-label={placeholder}
        placeholder={placeholder}
        maxLength={maxLength}
        className='bg-background h-9 pl-8'
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

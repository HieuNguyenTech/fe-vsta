'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import type { PublicBranch } from '../../server';

type BranchNetworkListProps = {
  branches: PublicBranch[];
  branchPath: string;
  labels: {
    search: string;
    searchPlaceholder: string;
    noResults: string;
    details: string;
    memberCount: string;
  };
};

export function BranchNetworkList({ branches, branchPath, labels }: BranchNetworkListProps) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return branches;
    return branches.filter((branch) =>
      [branch.name, branch.scope, branch.phone, branch.email, branch.description]
        .filter(Boolean)
        .some((value) => value?.toLocaleLowerCase().includes(query))
    );
  }, [branches, search]);

  return (
    <div className='flex flex-col gap-3'>
      <label className='relative block'>
        <Icons.search
          aria-hidden
          className='text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2'
        />
        <span className='sr-only'>{labels.search}</span>
        <input
          type='search'
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={labels.searchPlaceholder}
          className='border-vsta-bg-300 bg-vsta-bg-50 h-10 w-full rounded-[8px] border pr-3 pl-9 text-sm outline-none focus:border-vsta-primary-500 focus:ring-2 focus:ring-vsta-primary-200'
        />
      </label>

      {filtered.length === 0 ? (
        <p className='py-6 text-sm text-vsta-fg-700'>{labels.noResults}</p>
      ) : (
        filtered.map((branch) => {
          return (
            <article
              key={branch.name}
              className='rounded-[10px] border border-vsta-bg-300 bg-vsta-bg-50'
            >
              <div className='flex w-full flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between'>
                <span className='flex min-w-0 items-center gap-3'>
                  <span className='flex size-9 shrink-0 items-center justify-center rounded-[7px] bg-vsta-secondary-100 text-vsta-primary-800'>
                    <Icons.mapPin aria-hidden className='size-4' />
                  </span>
                  <span className='min-w-0'>
                    <span className='block font-bold text-vsta-fg-950'>{branch.name}</span>
                    {branch.scope && (
                      <span className='block truncate text-sm text-vsta-fg-700'>
                        {branch.scope}
                      </span>
                    )}
                  </span>
                </span>
                <span className='flex shrink-0 items-center gap-3 text-sm font-semibold text-vsta-primary-800'>
                  {labels.memberCount.replace('{count}', String(branch.memberCount))}
                  <Link
                    href={`${branchPath}/${branch.id}`}
                    className='inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-vsta-primary-800 hover:underline'
                  >
                    {labels.details}
                    <Icons.arrowRight aria-hidden className='size-3.5' />
                  </Link>
                </span>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}

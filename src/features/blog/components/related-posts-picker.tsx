'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { blogPostQueries } from '../api/queries';
import type { BlogPostSummary } from '../api/types';

const MAX_RELATED = 10;
/** The API cannot search by title, so the search runs over the newest posts it can return. */
const SEARCHABLE = { page: 1, limit: 100 };

interface RelatedPostsPickerProps {
  value: string[];
  onChange: (value: string[]) => void;
  /** The post being edited, which cannot be related to itself. */
  postId?: string;
  /** Posts already related, which may be older than the searchable ones. */
  initialPosts?: BlogPostSummary[];
}

export function RelatedPostsPicker({
  value,
  onChange,
  postId,
  initialPosts = []
}: RelatedPostsPickerProps) {
  const { locale, t } = useDashboardI18n();
  const [open, setOpen] = useState(false);
  const listId = useId();
  const posts = useQuery(blogPostQueries.list(SEARCHABLE));
  const byId = new Map(
    [...initialPosts, ...(posts.data?.data ?? [])].map((post) => [post.id, post])
  );
  const options = (posts.data?.data ?? []).filter(
    (post) => post.id !== postId && !value.includes(post.id)
  );
  const isFull = value.length >= MAX_RELATED;

  return (
    <div className='space-y-3'>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type='button'
              variant='outline'
              role='combobox'
              aria-expanded={open}
              aria-controls={listId}
              disabled={isFull}
              className='text-muted-foreground w-full justify-between font-normal'
            />
          }
        >
          {isFull ? interpolate(t.blog.relatedFull, { count: MAX_RELATED }) : t.blog.searchPosts}
          <Icons.search className='size-4 opacity-50' />
        </PopoverTrigger>
        <PopoverContent className='w-(--anchor-width) p-0'>
          <Command>
            <CommandInput placeholder={t.blog.enterTitle} />
            <CommandList id={listId}>
              <CommandEmpty>
                {posts.isPending ? t.common.loading : (posts.error?.message ?? t.blog.noPosts)}
              </CommandEmpty>
              <CommandGroup>
                {options.map((post) => (
                  <CommandItem
                    key={post.id}
                    value={post.id}
                    keywords={[post.title.vi, post.title.en]}
                    onSelect={() => {
                      onChange([...value, post.id]);
                      setOpen(false);
                    }}
                  >
                    <span className='line-clamp-2 flex-1'>{post.title[locale]}</span>
                    {post.status === 'draft' && (
                      <span className='text-muted-foreground text-xs'>{t.blog.status.draft}</span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && (
        <ol className='space-y-2'>
          {value.map((id) => {
            const title = byId.get(id)?.title[locale] ?? id;
            return (
              <li key={id} className='flex items-center gap-2 rounded-md border p-2 text-sm'>
                <span className='line-clamp-2 flex-1'>{title}</span>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={interpolate(t.form.removeItem, { name: title })}
                  onClick={() => onChange(value.filter((item) => item !== id))}
                >
                  <Icons.close className='size-4' />
                </Button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

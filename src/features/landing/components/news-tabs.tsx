'use client';

import { Tabs } from '@base-ui/react/tabs';
import { cn } from '@/lib/utils';
import { focusRing } from './primitives';

export function NewsTabs({
  tabs
}: {
  tabs: { id: string; label: string; content: React.ReactNode }[];
}) {
  return (
    <Tabs.Root
      defaultValue={tabs[0].id}
      className='flex min-w-0 flex-col self-start rounded-[8px] border-vsta-bg-300 lg:border lg:bg-vsta-bg-50 lg:p-6'
    >
      <Tabs.List className='flex flex-wrap gap-2'>
        {tabs.map((tab) => (
          <Tabs.Tab
            key={tab.id}
            value={tab.id}
            className={cn(
              'h-8 cursor-pointer rounded-full bg-vsta-bg-100 px-4 text-[13px]/[1.5] font-medium text-vsta-fg-700 transition-colors hover:bg-vsta-secondary-100 data-active:bg-vsta-primary-500 data-active:text-vsta-bg-50',
              focusRing
            )}
          >
            {tab.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map((tab) => (
        <Tabs.Panel
          key={tab.id}
          value={tab.id}
          className='mt-4 flex flex-col gap-4 transition-opacity duration-200 outline-none data-starting-style:opacity-0 lg:mt-5 lg:gap-5'
        >
          {tab.content}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}

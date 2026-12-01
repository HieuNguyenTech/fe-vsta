'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';

/** Moves or removes one row of an ordered list in a form. */
export function ListItemActions({
  name,
  index,
  count,
  onMove,
  onRemove
}: {
  /** Names the row for screen readers. */
  name: string;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const { t } = useDashboardI18n();

  return (
    <div className='flex shrink-0'>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        disabled={index === 0}
        aria-label={interpolate(t.events.moveUp, { name })}
        onClick={() => onMove(index - 1)}
      >
        <Icons.chevronUp className='size-4' />
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        disabled={index === count - 1}
        aria-label={interpolate(t.events.moveDown, { name })}
        onClick={() => onMove(index + 1)}
      >
        <Icons.chevronDown className='size-4' />
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        aria-label={interpolate(t.form.removeItem, { name })}
        onClick={onRemove}
      >
        <Icons.trash className='size-4' />
      </Button>
    </div>
  );
}

'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';

/**
 * A list of rows the person adds to and removes from, each row drawn by `renderRow`. `form` is
 * the form of `useAppForm`; `name` is the array field.
 */
export function RepeatedRows({
  form,
  name,
  title,
  hint,
  addLabel,
  removeLabel,
  empty,
  max = 100,
  renderRow
}: {
  form: { Field: React.ComponentType<any> };
  name: string;
  title: string;
  hint?: string;
  addLabel: string;
  removeLabel: string;
  /** The value of a new row. */
  empty: unknown;
  max?: number;
  renderRow: (index: number) => React.ReactNode;
}) {
  return (
    <form.Field name={name} mode='array'>
      {(field: {
        state: { value: unknown[] };
        pushValue: (row: unknown) => void;
        removeValue: (index: number) => void;
      }) => (
        <fieldset className='space-y-3'>
          <div>
            <legend className='text-sm font-medium'>{title}</legend>
            {hint && <p className='text-muted-foreground text-xs'>{hint}</p>}
          </div>
          {field.state.value.map((_, index) => (
            <div key={index} className='bg-muted/30 flex items-start gap-2 rounded-md border p-3'>
              <div className='min-w-0 flex-1'>{renderRow(index)}</div>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label={removeLabel}
                onClick={() => field.removeValue(index)}
              >
                <Icons.trash className='size-4' />
              </Button>
            </div>
          ))}
          {field.state.value.length < max && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => field.pushValue(structuredClone(empty))}
            >
              <Icons.add className='mr-2 size-4' /> {addLabel}
            </Button>
          )}
        </fieldset>
      )}
    </form.Field>
  );
}

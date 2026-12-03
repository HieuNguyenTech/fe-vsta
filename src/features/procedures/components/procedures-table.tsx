'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { LOCALES } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { procedureQueries } from '../api/queries';
import { PROCEDURE_KEYS, type ProcedureKey } from '../keys';
import { ProcedureFormDialog } from './procedure-form-dialog';

/** The procedure pages of the legal section: fixed pages whose content is filled in here. */
export function ProceduresTable() {
  const { t } = useDashboardI18n();

  return (
    <div className='overflow-x-auto rounded-lg border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t.pageContent.page}</TableHead>
            <TableHead>{t.procedures.summary}</TableHead>
            <TableHead>{t.common.slug}</TableHead>
            <TableHead className='w-24 text-right'>{t.common.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PROCEDURE_KEYS.map((key) => (
            <ProcedureRow key={key} procedureKey={key} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ProcedureRow({ procedureKey }: { procedureKey: ProcedureKey }) {
  const [editOpen, setEditOpen] = useState(false);
  const page = useQuery(procedureQueries.detail(procedureKey));
  const { t } = useDashboardI18n();
  const name = t.procedures.names[procedureKey];

  function summary() {
    if (page.isPending) return '…';
    if (page.isError) return page.error.message;
    if (!page.data.updatedAt) return t.pageContent.notWritten;
    return interpolate(t.procedures.counts, {
      cards: page.data.infoCards.length,
      steps: page.data.steps.length,
      files: page.data.files.length
    });
  }

  return (
    <TableRow>
      <TableCell className='font-medium'>{name}</TableCell>
      <TableCell className='text-muted-foreground'>
        <span role={page.isError ? 'alert' : undefined}>{summary()}</span>
      </TableCell>
      <TableCell>
        <div className='text-muted-foreground flex flex-col text-xs'>
          {LOCALES.map((item) => (
            <span key={item}>{localePath(item, `legal.${procedureKey}`)}</span>
          ))}
        </div>
      </TableCell>
      <TableCell className='text-right'>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.common.editItem, { name })}
          // The form starts from the saved content, so it waits for it.
          disabled={!page.data}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && page.data && (
          <ProcedureFormDialog
            procedureKey={procedureKey}
            page={page.data}
            open={editOpen}
            onOpenChange={setEditOpen}
          />
        )}
      </TableCell>
    </TableRow>
  );
}

'use client';

import { useMemo } from 'react';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import type { Product } from '../../api/types';
import type { ColumnDef } from '@tanstack/react-table';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { Icons } from '@/components/icons';
import Image from 'next/image';
import { CellAction } from './cell-action';
import { CATEGORY_VALUES } from './options';

export function useProductColumns() {
  const { t } = useDashboardI18n();

  return useMemo<ColumnDef<DataTableFeatures, Product>[]>(() => {
    const categoryLabels: Record<string, string> = t.products.tableCategories;

    return [
      {
        accessorKey: 'photo_url',
        header: t.products.imageColumn,
        cell: ({ row }) => {
          return (
            <div className='relative aspect-square'>
              <Image
                src={row.getValue('photo_url')}
                alt={row.getValue('name')}
                fill
                sizes='80px'
                className='rounded-lg'
              />
            </div>
          );
        }
      },
      {
        id: 'name',
        accessorKey: 'name',
        header: ({ column }) => <DataTableColumnHeader column={column} label={t.common.name} />,
        cell: ({ cell }) => <div>{cell.getValue<Product['name']>()}</div>,
        meta: {
          label: t.common.name,
          placeholder: t.products.searchPlaceholder,
          variant: 'text',
          icon: Icons.text
        },
        enableColumnFilter: true
      },
      {
        id: 'category',
        accessorKey: 'category',
        enableSorting: false,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} label={t.products.category} />
        ),
        cell: ({ cell }) => {
          const status = cell.getValue<Product['category']>();
          const Icon = status === 'active' ? Icons.circleCheck : Icons.xCircle;

          return (
            <Badge variant='outline' className='capitalize'>
              <Icon />
              {categoryLabels[status] ?? status}
            </Badge>
          );
        },
        enableColumnFilter: true,
        meta: {
          label: t.products.categoriesFilter,
          variant: 'multiSelect',
          options: CATEGORY_VALUES.map((value) => ({ value, label: categoryLabels[value] }))
        }
      },
      {
        accessorKey: 'price',
        header: t.products.priceColumn
      },
      {
        accessorKey: 'description',
        header: t.products.descriptionColumn
      },

      {
        id: 'actions',
        cell: ({ row }) => <CellAction data={row.original} />
      }
    ];
  }, [t]);
}

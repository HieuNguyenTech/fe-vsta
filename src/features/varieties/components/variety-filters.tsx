'use client';

import { ALL, FilterSelect } from '@/components/filter-select';
import { TableSearch } from '@/components/data-table/table-search';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import {
  CIRCULATION_FORMS,
  VALIDITIES,
  type CirculationForm,
  type Validity,
  type VarietyStatus
} from '../api/types';

type Values<S> = {
  search: string;
  status: S | null;
  categoryId: string | null;
  form: CirculationForm | null;
  validity: Validity | null;
};

/** The search and the filters above a table of varieties, of the office and of the owner. */
export function VarietyFilters<S extends VarietyStatus>({
  values,
  statuses,
  categories = [],
  onChange
}: {
  values: Values<S>;
  statuses: readonly S[];
  categories?: { id: string; name: string }[];
  onChange: (next: Partial<Values<S>>) => void;
}) {
  const { t } = useDashboardI18n();
  const read = <T extends string>(value: string) => (value === ALL ? null : (value as T));

  return (
    <div className='flex flex-wrap gap-2'>
      <TableSearch
        placeholder={t.varieties.search}
        value={values.search}
        onChange={(search) => onChange({ search })}
      />
      <FilterSelect
        label={t.common.status}
        items={[
          { value: ALL, label: t.varieties.allStatuses },
          ...statuses.map((value) => ({
            value,
            label: t.varieties.statuses[value]
          }))
        ]}
        value={values.status ?? ALL}
        onChange={(value) => onChange({ status: read<S>(value) })}
      />
      <FilterSelect
        label={t.varieties.fields.category}
        items={[
          { value: ALL, label: t.varieties.allCategories },
          ...categories.map((item) => ({ value: item.id, label: item.name }))
        ]}
        value={values.categoryId ?? ALL}
        onChange={(value) => onChange({ categoryId: read(value) })}
      />
      <FilterSelect
        label={t.varieties.fields.form}
        items={[
          { value: ALL, label: t.varieties.allForms },
          ...CIRCULATION_FORMS.map((value) => ({
            value,
            label: t.varieties.forms[value]
          }))
        ]}
        value={values.form ?? ALL}
        onChange={(value) => onChange({ form: read<CirculationForm>(value) })}
      />
      <FilterSelect
        label={t.varieties.fields.validity}
        items={[
          { value: ALL, label: t.varieties.allValidities },
          ...VALIDITIES.map((value) => ({
            value,
            label: t.varieties.validities[value]
          }))
        ]}
        value={values.validity ?? ALL}
        onChange={(value) => onChange({ validity: read<Validity>(value) })}
      />
    </div>
  );
}

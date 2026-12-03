import { mutationOptions, queryOptions } from '@tanstack/react-query';
import type { ProcedureKey } from '../keys';
import { getProcedure, saveProcedure } from './service';
import type { ProcedurePayload } from './types';

export const procedureQueries = {
  all: () => ['procedures'] as const,
  detail: (key: ProcedureKey) =>
    queryOptions({
      queryKey: [...procedureQueries.all(), key] as const,
      queryFn: () => getProcedure(key)
    })
};

export const procedureMutations = {
  save: () =>
    mutationOptions({
      mutationFn: ({ key, values }: { key: ProcedureKey; values: ProcedurePayload }) =>
        saveProcedure(key, values)
    })
};

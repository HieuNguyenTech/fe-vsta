import { apiClient, type ApiResponse } from '@/lib/api-client';
import type { ProcedureKey } from '../keys';
import type { ProcedurePage, ProcedurePayload } from './types';

export {
  MAX_LARGE_FILE_SIZE as MAX_TEMPLATE_SIZE,
  uploadLargeFile as uploadTemplate
} from '@/lib/upload-large-file';

const PROCEDURES = '/association/procedures';

export async function getProcedure(key: ProcedureKey) {
  return (await apiClient<ApiResponse<ProcedurePage>>(`${PROCEDURES}/${key}`)).data;
}

/** Creates the content of the page, or replaces it. */
export async function saveProcedure(key: ProcedureKey, payload: ProcedurePayload) {
  return apiClient(`${PROCEDURES}/${key}`, { method: 'PUT', body: JSON.stringify(payload) });
}

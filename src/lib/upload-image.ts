import { apiClient, type ApiResponse } from '@/lib/api-client';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { fileToBase64 } from '@/lib/file-to-base64';

/** Members have no access to the library: their files go through the member area. */
const inMemberArea = () => window.location.pathname.startsWith('/portal');

/** Stores an image in the backend's media library and returns its public URL. */
export async function uploadImage(file: File, folder: string): Promise<string> {
  const data = await fileToBase64(file);
  const member = inMemberArea();
  const body = member
    ? { filename: file.name, data }
    : { filename: file.name, mimeType: file.type, data, folder };
  const response = await apiClient<ApiResponse<{ url: string }>>(
    member ? '/member-portal/media' : '/media',
    { method: 'POST', body: JSON.stringify(body) }
  );
  return response.data.url.startsWith('http')
    ? response.data.url
    : `${PUBLIC_BACKEND_URL}${response.data.url}`;
}

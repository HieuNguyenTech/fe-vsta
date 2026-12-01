import { apiClient, type ApiResponse } from '@/lib/api-client';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { fileToBase64 } from '@/lib/file-to-base64';

/** Stores an image in the backend's media library and returns its public URL. */
export async function uploadImage(file: File, folder: string): Promise<string> {
  const response = await apiClient<ApiResponse<{ url: string }>>('/media', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      data: await fileToBase64(file),
      folder
    })
  });
  return response.data.url.startsWith('http')
    ? response.data.url
    : `${PUBLIC_BACKEND_URL}${response.data.url}`;
}

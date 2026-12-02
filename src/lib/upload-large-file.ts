import { apiClient, type ApiResponse } from '@/lib/api-client';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { fileToBase64 } from '@/lib/file-to-base64';

/** Largest file the backend takes this way. */
export const MAX_LARGE_FILE_SIZE = 2 * 1024 * 1024 * 1024;

/** A file goes up in pieces this big, so no request is large. */
const CHUNK_SIZE = 4 * 1024 * 1024;
const CHUNK_TRIES = 3;

/**
 * Stores a big file (a video or a PDF) in the backend's media library and returns the address
 * that serves it. `onProgress` gets the share sent, from 0 to 1.
 */
export async function uploadLargeFile(
  file: File,
  onProgress?: (share: number) => void
): Promise<string> {
  const { uploadId } = (
    await apiClient<ApiResponse<{ uploadId: string }>>('/media/large', {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, mimeType: file.type, size: file.size })
    })
  ).data;

  for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
    const data = await fileToBase64(file.slice(offset, offset + CHUNK_SIZE));
    for (let attempt = 1; ; attempt++) {
      try {
        await apiClient(`/media/large/${uploadId}/chunk`, {
          method: 'POST',
          body: JSON.stringify({ offset, data })
        });
        break;
      } catch (error) {
        // A dropped connection is retried; anything the server refused is not.
        if (attempt >= CHUNK_TRIES || !(error instanceof TypeError)) throw error;
      }
    }
    onProgress?.(Math.min(offset + CHUNK_SIZE, file.size) / file.size);
  }

  const response = await apiClient<ApiResponse<{ url: string }>>(
    `/media/large/${uploadId}/finish`,
    {
      method: 'POST',
      body: '{}'
    }
  );
  return response.data.url.startsWith('http')
    ? response.data.url
    : `${PUBLIC_BACKEND_URL}${response.data.url}`;
}

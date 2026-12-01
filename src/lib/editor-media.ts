import { uploadImage } from '@/lib/upload-image';

/** The backend's media library takes files up to 5 MB. */
const MAX_SIZE = 5 * 1024 * 1024;

/** No SVG: it can carry scripts. Video formats are the ones browsers can play. */
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];

/** Why a file cannot go into the editor, or `undefined` when it can. */
export function getMediaError(file: File): 'unsupported' | 'tooLarge' | undefined {
  if (!TYPES.includes(file.type)) return 'unsupported';
  if (file.size > MAX_SIZE) return 'tooLarge';
}

/** Stores a file chosen in the editor and returns its public URL. */
export function uploadEditorMedia(file: File) {
  return uploadImage(file, 'editor');
}

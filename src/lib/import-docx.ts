import { uploadEditorMedia } from '@/lib/editor-media';

/** Converts a Word file to HTML. Embedded images are stored in the media library. */
export async function docxToHtml(file: File) {
  const mammoth = (await import('mammoth')).default;
  const { value } = await mammoth.convertToHtml(
    { arrayBuffer: await file.arrayBuffer() },
    {
      convertImage: mammoth.images.imgElement(async (image) => {
        const buffer = await image.readAsArrayBuffer();
        const type = image.contentType;
        const ext = type.split('/')[1] ?? 'png';
        const src = await uploadEditorMedia(new File([buffer], `word.${ext}`, { type }));
        return { src };
      })
    }
  );
  return value;
}

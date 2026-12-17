import { NextRequest } from 'next/server';
import { fileTypeOfContent, getFileType } from '@/lib/document-file';
import { fetchFile, isAllowedFile } from '@/lib/file-host';

export async function GET(request: NextRequest) {
  const source = request.nextUrl.searchParams.get('url');
  if (!source) return new Response('Missing file URL', { status: 400 });

  let url: URL;
  try {
    url = new URL(source);
  } catch {
    return new Response('Invalid file URL', { status: 400 });
  }

  if (!isAllowedFile(url)) {
    return new Response('Unsupported file URL', { status: 400 });
  }

  const response = await fetchFile(url);
  if (!response.ok || !response.body) {
    return new Response('Unable to load file', { status: response.status || 502 });
  }

  // The address may have no extension: what the file host says it is then decides.
  const type = fileTypeOfContent(response.headers.get('content-type')) ?? getFileType(url.href);
  if (type !== 'pdf' && type !== 'docx') {
    return new Response('Unsupported file type', { status: 415 });
  }

  if (type === 'docx') {
    const mammoth = (await import('mammoth')).default;
    const buffer = Buffer.from(await response.arrayBuffer());
    const { value } = await mammoth.convertToHtml({ buffer });
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font:15px/1.65 system-ui,sans-serif;max-width:820px;margin:0 auto;padding:24px;color:#111}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 8px}</style></head><body>${value}</body></html>`;
    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
          "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'",
        'Cache-Control': 'public, max-age=3600'
      }
    });
  }

  return new Response(response.body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}

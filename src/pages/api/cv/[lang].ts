import type { APIRoute } from 'astro';
import { BlobNotFoundError, get } from '@vercel/blob';

export const prerender = false;

const FILENAMES: Record<string, string> = {
  es: 'CV_Mateo_Serafini_Product_Engineer_ES.pdf',
  en: 'CV_Mateo_Serafini_Product_Engineer_EN.pdf',
};

function text(status: number, body: string) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang ?? '';
  if (!Object.hasOwn(FILENAMES, lang)) return text(404, 'Not found');

  const token = import.meta.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return text(503, 'CV unavailable');

  try {
    const result = await get(`cv/${lang}.pdf`, { access: 'private', token });
    if (!result || result.statusCode !== 200) return text(404, 'Not found');
    return new Response(result.stream, {
      status: 200,
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `attachment; filename="${FILENAMES[lang]}"`,
        'cache-control': 'public, max-age=0, s-maxage=3600',
      },
    });
  } catch (error) {
    if (error instanceof BlobNotFoundError) return text(404, 'Not found');
    console.error('cv: blob read failed', error instanceof Error ? error.name : 'unknown');
    return text(502, 'Bad gateway');
  }
};

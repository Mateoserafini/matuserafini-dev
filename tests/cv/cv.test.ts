import { beforeEach, describe, expect, it, vi } from 'vitest';

const getMock = vi.hoisted(() => vi.fn());
vi.mock('@vercel/blob', () => {
  class BlobNotFoundError extends Error {}
  return { get: getMock, BlobNotFoundError };
});

import { BlobNotFoundError } from '@vercel/blob';
import { GET } from '../../src/pages/api/cv/[lang]';

const TOKEN = 'vercel_blob_rw_secret_token_123';
const bytes = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55, 0, 255, 10]);

function blobResult() {
  return {
    statusCode: 200,
    stream: new Response(bytes).body,
    headers: new Headers(),
    blob: { contentType: 'application/pdf', size: bytes.length },
  };
}

function call(lang: string) {
  return GET({ params: { lang } } as never) as Promise<Response>;
}

beforeEach(() => {
  getMock.mockReset();
  vi.stubEnv('BLOB_READ_WRITE_TOKEN', TOKEN);
});

describe('GET /api/cv/[lang]', () => {
  it.each([
    ['es', 'ES'],
    ['en', 'EN'],
  ])('serves the %s PDF with download headers', async (lang, suffix) => {
    getMock.mockResolvedValue(blobResult());
    const res = await call(lang);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('content-disposition')).toBe(
      `attachment; filename="CV_Mateo_Serafini_Product_Engineer_${suffix}.pdf"`,
    );
    expect(res.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=3600');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes);
    expect(getMock).toHaveBeenCalledWith(`cv/${lang}.pdf`, { access: 'private', token: TOKEN });
  });

  it('404 for an invalid lang without calling blob', async () => {
    const res = await call('fr');
    expect(res.status).toBe(404);
    expect(getMock).not.toHaveBeenCalled();
  });

  it('503 plain text when the token is missing', async () => {
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '');
    const res = await call('es');
    expect(res.status).toBe(503);
    expect(res.headers.get('content-type')).toMatch(/^text\/plain/);
    expect(getMock).not.toHaveBeenCalled();
  });

  it('404 when the blob is not found (null)', async () => {
    getMock.mockResolvedValue(null);
    expect((await call('es')).status).toBe(404);
  });

  it('404 when blob throws BlobNotFoundError', async () => {
    getMock.mockRejectedValue(new BlobNotFoundError());
    expect((await call('en')).status).toBe(404);
  });

  it('502 on other errors without leaking the token', async () => {
    getMock.mockRejectedValue(new Error(`boom ${TOKEN} https://x.private.blob.vercel-storage.com/cv/es.pdf`));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await call('es');
    const body = await res.text();
    expect(res.status).toBe(502);
    expect(body).not.toContain(TOKEN);
    expect(JSON.stringify(log.mock.calls)).not.toContain(TOKEN);
    log.mockRestore();
  });
});

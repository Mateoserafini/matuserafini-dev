import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendMock = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

import { POST } from '../../src/pages/api/contact';
import { resetRateLimit, trackedKeys, consume, RATE_LIMIT } from '../../src/lib/contact/rateLimit';

const valid = { name: 'Ana', email: 'ana@example.com', message: 'Hola', website: '', lang: 'es' };

function call(body: unknown, ip = '1.1.1.1', init: { raw?: string; type?: string } = {}) {
  const request = new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'content-type': init.type ?? 'application/json' },
    body: init.raw ?? JSON.stringify(body),
  });
  return POST({ request, clientAddress: ip } as never) as Promise<Response>;
}

beforeEach(() => {
  resetRateLimit();
  sendMock.mockReset().mockResolvedValue({ data: { id: 'x' }, error: null });
  vi.stubEnv('RESEND_API_KEY', 're_test');
  vi.stubEnv('CONTACT_TO_EMAIL', 'to@example.com');
  vi.stubEnv('CONTACT_FROM_EMAIL', 'Portafolio <contacto@example.com>');
});

describe('POST /api/contact', () => {
  it('sends a valid message once', async () => {
    const res = await call({ ...valid, name: '  Ana  ' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sendMock).toHaveBeenCalledTimes(1);
    const arg = sendMock.mock.calls[0][0];
    expect(arg).toMatchObject({
      to: 'to@example.com',
      from: 'Portafolio <contacto@example.com>',
      replyTo: 'ana@example.com',
      subject: 'Portafolio: mensaje de Ana',
    });
    expect(arg.text).toContain('Hola');
    expect(arg.text).toContain('ana@example.com');
    expect(arg.text).toContain('es');
  });

  it.each([
    ['name', { name: '   ' }],
    ['name', { name: 'a'.repeat(101) }],
    ['email', { email: 'nope' }],
    ['email', { email: 'a'.repeat(250) + '@x.com' }],
    ['message', { message: '  ' }],
    ['message', { message: 'a'.repeat(5001) }],
  ])('rejects invalid %s', async (field, patch) => {
    const res = await call({ ...valid, ...patch });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, error: 'invalid', fields: [field] });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('lists every invalid field', async () => {
    const res = await call({ lang: 'en' });
    expect(res.status).toBe(400);
    expect((await res.json()).fields.sort()).toEqual(['email', 'message', 'name']);
  });

  it('rejects non-JSON, malformed and oversized bodies', async () => {
    expect((await call(null, '2.2.2.2', { type: 'text/plain', raw: 'hi' })).status).toBe(400);
    expect((await call(null, '2.2.2.2', { raw: '{bad' })).status).toBe(400);
    const big = { ...valid, message: 'a'.repeat(21 * 1024) };
    expect((await call(big)).status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('answers 200 to the honeypot without sending', async () => {
    const res = await call({ ...valid, website: 'http://spam' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('rate limits the 6th request from the same IP', async () => {
    for (let i = 0; i < 5; i++) expect((await call(valid, '3.3.3.3')).status).toBe(200);
    const res = await call(valid, '3.3.3.3');
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ ok: false, error: 'rate_limited' });
    expect(sendMock).toHaveBeenCalledTimes(5);
    expect((await call(valid, '4.4.4.4')).status).toBe(200);
  });

  it('returns 503 when env is missing', async () => {
    vi.stubEnv('RESEND_API_KEY', '');
    const res = await call(valid);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: 'not_configured' });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('returns 500 when Resend fails', async () => {
    sendMock.mockResolvedValue({ data: null, error: { message: 'boom' } });
    const res = await call(valid);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, error: 'send_failed' });
    sendMock.mockRejectedValue(new Error('network'));
    expect((await call(valid)).status).toBe(500);
  });
});

describe('rate limiter', () => {
  it('allows again after the window and prunes old keys', () => {
    const t0 = 1_000_000;
    for (let i = 0; i < RATE_LIMIT.max; i++) expect(consume('a', t0)).toBe(true);
    expect(consume('a', t0 + 1)).toBe(false);
    expect(consume('b', t0 + RATE_LIMIT.windowMs + 1)).toBe(true);
    expect(trackedKeys()).toBe(1);
    expect(consume('a', t0 + RATE_LIMIT.windowMs + 2)).toBe(true);
  });
});

describe('POST /api/contact hardening', () => {
  const big = JSON.stringify({ ...valid, message: 'x'.repeat(30_000) });

  it('rejects an oversized body even when content-length lies', async () => {
    const request = new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '10' },
      body: big,
    });
    const res = (await POST({ request, clientAddress: '1.1.1.1' } as never)) as Response;
    expect(res.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('stops reading a streamed oversized body without content-length', async () => {
    let pulled = 0;
    const chunk = new TextEncoder().encode('x'.repeat(8_000));
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        if (pulled > 100) controller.close();
        else controller.enqueue(chunk);
      },
    });
    const request = new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: stream,
      duplex: 'half',
    } as RequestInit);
    const res = (await POST({ request, clientAddress: '1.1.1.1' } as never)) as Response;
    expect(res.status).toBe(400);
    expect(pulled).toBeLessThan(10);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('keeps line breaks in the name out of the subject', async () => {
    await call({ ...valid, name: 'Ana\r\nBcc: x@y.com' });
    const arg = sendMock.mock.calls[0][0];
    expect(arg.subject).not.toMatch(/[\r\n]/);
    expect(arg.html).toBeUndefined();
  });

  it('never returns the API key', async () => {
    sendMock.mockResolvedValue({ data: null, error: { name: 'x', message: 'bad key re_test' } });
    const res = await call(valid);
    expect(await res.text()).not.toContain('re_test');
  });

  it('rate limits by client address, ignoring x-forwarded-for', async () => {
    for (let i = 0; i < RATE_LIMIT.max; i++) {
      const request = new Request('http://localhost/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': `9.9.9.${i}` },
        body: JSON.stringify(valid),
      });
      expect(((await POST({ request, clientAddress: '2.2.2.2' } as never)) as Response).status).toBe(200);
    }
    const res = await call(valid, '2.2.2.2');
    expect(res.status).toBe(429);
  });

  it('caps the number of tracked clients', () => {
    for (let i = 0; i < RATE_LIMIT.maxKeys + 500; i++) consume(`k${i}`);
    expect(trackedKeys()).toBeLessThanOrEqual(RATE_LIMIT.maxKeys);
  });
});

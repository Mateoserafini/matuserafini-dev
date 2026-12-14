import type { APIRoute } from 'astro';
import { consume } from '../../lib/contact/rateLimit';
import { readEnv, sendContactEmail } from '../../lib/contact/send';
import { LIMITS, validateContact } from '../../lib/contact/validate';

export const prerender = false;

type ErrorCode = 'invalid' | 'rate_limited' | 'send_failed' | 'not_configured';

function reply(status: number, body: { ok: boolean; error?: ErrorCode; fields?: string[] }) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

// clientAddress comes from the platform. Without it, only headers Vercel overwrites at its
// edge are trusted; plain x-forwarded-for is client-controlled and is ignored.
function clientKey(clientAddress: string | undefined, headers: Headers): string {
  if (clientAddress) return clientAddress;
  for (const name of ['x-vercel-forwarded-for', 'x-real-ip']) {
    const first = headers.get(name)?.split(',')[0].trim();
    if (first) return first;
  }
  return 'unknown';
}

// Reads at most LIMITS.body bytes, aborting the stream as soon as it grows past it.
async function readLimited(request: Request): Promise<string | undefined> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > LIMITS.body) {
      await reader.cancel();
      return undefined;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

async function readJson(request: Request): Promise<unknown | undefined> {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return undefined;
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > LIMITS.body) return undefined;
  const text = await readLimited(request);
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let ip: string | undefined;
  try {
    ip = clientAddress;
  } catch {
    ip = undefined;
  }

  const body = await readJson(request);
  if (body === undefined) return reply(400, { ok: false, error: 'invalid' });

  const parsed = validateContact(body);
  if (!parsed.ok) return reply(400, { ok: false, error: 'invalid', fields: parsed.fields });

  if (parsed.data.website) return reply(200, { ok: true });

  const env = readEnv();
  if (!env) return reply(503, { ok: false, error: 'not_configured' });

  if (!consume(clientKey(ip, request.headers))) return reply(429, { ok: false, error: 'rate_limited' });

  const sent = await sendContactEmail(parsed.data, env);
  if (!sent) console.error('contact: Resend did not accept the message');
  return sent ? reply(200, { ok: true }) : reply(500, { ok: false, error: 'send_failed' });
};

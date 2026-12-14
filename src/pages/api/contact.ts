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

function clientIp(request: Request, clientAddress?: string): string {
  if (clientAddress) return clientAddress;
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

async function readJson(request: Request): Promise<unknown | undefined> {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return undefined;
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > LIMITS.body) return undefined;
  const text = await request.text();
  if (new TextEncoder().encode(text).length > LIMITS.body) return undefined;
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

  if (!consume(clientIp(request, ip))) return reply(429, { ok: false, error: 'rate_limited' });

  const sent = await sendContactEmail(parsed.data, env);
  return sent ? reply(200, { ok: true }) : reply(500, { ok: false, error: 'send_failed' });
};

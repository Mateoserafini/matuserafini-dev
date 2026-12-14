import { Resend } from 'resend';
import type { ContactInput } from './validate';

export interface ContactEnv {
  apiKey: string;
  to: string;
  from: string;
}

export function readEnv(): ContactEnv | null {
  const pick = (name: string): string =>
    (process.env[name] || (import.meta.env as Record<string, string | undefined>)[name] || '').trim();
  const apiKey = pick('RESEND_API_KEY');
  const to = pick('CONTACT_TO_EMAIL');
  const from = pick('CONTACT_FROM_EMAIL');
  return apiKey && to && from ? { apiKey, to, from } : null;
}

export function buildEmail(input: ContactInput, env: ContactEnv) {
  return {
    from: env.from,
    to: env.to,
    replyTo: input.email,
    subject: `Portafolio: mensaje de ${input.name.replace(/[\r\n]+/g, ' ')}`,
    text: `Nombre: ${input.name}\nEmail: ${input.email}\nIdioma: ${input.lang}\n\n${input.message}\n`,
  };
}

/** Returns true when Resend accepted the message. Never throws. */
export async function sendContactEmail(input: ContactInput, env: ContactEnv): Promise<boolean> {
  try {
    const resend = new Resend(env.apiKey);
    const { error } = await resend.emails.send(buildEmail(input, env));
    return !error;
  } catch {
    return false;
  }
}

import { z } from 'zod';

export const LIMITS = { name: 100, email: 254, message: 5000, body: 20 * 1024 } as const;

const schema = z.object({
  name: z.string().trim().min(1).max(LIMITS.name),
  email: z.string().trim().max(LIMITS.email).pipe(z.email()),
  message: z.string().trim().min(1).max(LIMITS.message),
  website: z.string().optional(),
  lang: z.enum(['es', 'en']).catch('es'),
});

export type ContactInput = {
  name: string;
  email: string;
  message: string;
  website: string;
  lang: 'es' | 'en';
};

export type ValidationResult =
  | { ok: true; data: ContactInput }
  | { ok: false; fields: string[] };

export function validateContact(input: unknown): ValidationResult {
  const raw = input && typeof input === 'object' ? input : {};
  const result = schema.safeParse(raw);
  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((i) => String(i.path[0])))];
    return { ok: false, fields };
  }
  const { website, ...rest } = result.data;
  return { ok: true, data: { ...rest, website: website ?? '' } };
}

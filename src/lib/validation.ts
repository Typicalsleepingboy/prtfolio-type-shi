import { z } from 'zod';

const OPTIONAL_SAFE_HTTP_URL = z
  .string()
  .trim()
  .max(500, 'Visit URL is too long.')
  .refine((value) => {
    if (value === '') return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Visit URL must start with https:// or http://');

export const uuidSchema = z
  .string()
  .trim()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    'Invalid project identifier.'
  );

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required.').max(80),
  password: z.string().min(1, 'Password is required.').max(200),
  secretPath: z.string().trim().min(12).max(96),
});

export const projectInputSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters.').max(140),
  role: z.string().trim().min(2, 'Role must be at least 2 characters.').max(120),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters.')
    .max(600, 'Description must be 600 characters or fewer.'),
  techStack: z
    .array(z.string().trim().min(1).max(32))
    .min(1, 'Select at least one technology.')
    .max(10, 'Select up to 10 technologies.'),
  visitUrl: OPTIONAL_SAFE_HTTP_URL,
  sortOrder: z.number().int().min(-999).max(9999).default(0),
  published: z.boolean().default(true),
});

export function parsePageParam(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, 10_000);
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return base || 'project';
}

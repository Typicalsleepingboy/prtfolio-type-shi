import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const RESERVED_SLUGS = new Set([
  'projects',
  'api',
  'images',
  'cv',
  '_astro',
  'admin',
  'dashboard',
  'login',
  'panel',
  'cms',
  'wp-admin',
  'favicon.svg',
  'robots.txt',
]);

const SECRET_SLUG_PATTERN = /^[a-zA-Z0-9_-]{12,96}$/;

let cachedEnvFile: Map<string, string> | null = null;
let cachedEnvMtime = -1;

function loadDotEnvRaw(): Map<string, string> {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) {
    cachedEnvFile = new Map();
    cachedEnvMtime = -1;
    return cachedEnvFile;
  }

  try {
    const mtime = statSync(envPath).mtimeMs;
    if (cachedEnvFile && cachedEnvMtime === mtime) {
      return cachedEnvFile;
    }
    const content = readFileSync(envPath, 'utf8');
    const parsed = new Map<string, string>();
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let value = line.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key) parsed.set(key, value);
    }
    cachedEnvFile = parsed;
    cachedEnvMtime = mtime;
    return parsed;
  } catch {
    return new Map();
  }
}

function readEnvValue(key: string): string {
  const fromProcess = (process.env[key] ?? '').trim();
  if (fromProcess) return fromProcess;
  return (loadDotEnvRaw().get(key) ?? '').trim();
}

export interface ServerConfig {
  databaseUrl: string;
  databaseSsl: boolean;
  adminSecretPath: string;
  adminUsername: string;
  adminPasswordHash: string;
  sessionSecret: string;
  trustProxy: boolean;
}

export function getServerConfig(): ServerConfig {
  const rawSlug = readEnvValue('ADMIN_SECRET_PATH');
  const validSlug =
    SECRET_SLUG_PATTERN.test(rawSlug) && !RESERVED_SLUGS.has(rawSlug.toLowerCase())
      ? rawSlug
      : '';

  const rawHash = readEnvValue('ADMIN_PASSWORD_HASH');
  const fileHash = (loadDotEnvRaw().get('ADMIN_PASSWORD_HASH') ?? '').trim();
  const validProcessHash =
    (rawHash.startsWith('scrypt$') || rawHash.startsWith('scrypt:')) && rawHash.length >= 160;
  const adminPasswordHash = validProcessHash ? rawHash : fileHash || rawHash;

  return {
    databaseUrl: readEnvValue('DATABASE_URL'),
    databaseSsl: readEnvValue('DATABASE_SSL').toLowerCase() === 'true',
    adminSecretPath: validSlug,
    adminUsername: readEnvValue('ADMIN_USERNAME'),
    adminPasswordHash,
    sessionSecret: readEnvValue('SESSION_SECRET'),
    trustProxy: readEnvValue('TRUST_PROXY').toLowerCase() === 'true',
  };
}

export function isAdminConfigured(config: ServerConfig = getServerConfig()): boolean {
  const hasValidHash =
    (config.adminPasswordHash.startsWith('scrypt$') ||
      config.adminPasswordHash.startsWith('scrypt:')) &&
    config.adminPasswordHash.length >= 160;

  return (
    config.adminSecretPath.length >= 12 &&
    config.adminUsername.length >= 2 &&
    hasValidHash &&
    config.sessionSecret.length >= 32
  );
}

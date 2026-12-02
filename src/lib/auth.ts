import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { dbQuery } from './db';
import { getServerConfig, isAdminConfigured } from './env';
import { hashIp } from './security-log';

const SESSION_COOKIE_NAME = 'nsg_admin_session';
const SESSION_TTL_SECONDS = 8 * 60 * 60;

export interface AuthenticatedSession {
  sessionId: string;
  username: string;
  csrfToken: string;
}

function sha256Buffer(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function constantTimeEqualString(a: string, b: string): boolean {
  return timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

export function matchesSecretPath(candidate: string | undefined): boolean {
  const { adminSecretPath } = getServerConfig();
  if (!adminSecretPath || !candidate) return false;
  return constantTimeEqualString(candidate.trim(), adminSecretPath);
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  const sep = storedHash.startsWith('scrypt:') ? ':' : '$';
  const parts = storedHash.split(sep);
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex || hashHex.length !== 128) return false;
  try {
    const expected = Buffer.from(hashHex, 'hex');
    const derived = scryptSync(plain, saltHex, 64, { N: 16384, r: 8, p: 1 });
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const config = getServerConfig();
  if (!isAdminConfigured(config)) return false;
  const userOk = constantTimeEqualString(username.trim(), config.adminUsername);
  const passOk = verifyPassword(password, config.adminPasswordHash);
  return userOk && passOk;
}

function signToken(rawToken: string, secret: string): string {
  return createHmac('sha256', secret).update(rawToken).digest('hex');
}

function parseCookies(cookieHeader: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) map.set(key, val);
  }
  return map;
}

function isSecureRequest(request: Request): boolean {
  const { trustProxy } = getServerConfig();
  if (trustProxy && request.headers.get('x-forwarded-proto') === 'https') {
    return true;
  }
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildSessionCookie(rawToken: string, request: Request): string {
  const { sessionSecret } = getServerConfig();
  const signature = signToken(rawToken, sessionSecret);
  const parts = [
    `${SESSION_COOKIE_NAME}=${rawToken}.${signature}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecureRequest(request)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearSessionCookie(request: Request): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (isSecureRequest(request)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export async function createAdminSession(
  username: string,
  ip: string,
  request: Request
): Promise<{ cookieHeader: string; csrfToken: string }> {
  const rawToken = randomBytes(32).toString('hex');
  const sessionId = sha256Hex(rawToken);
  const csrfToken = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await dbQuery('DELETE FROM admin_sessions WHERE expires_at <= NOW()');
  await dbQuery(
    `INSERT INTO admin_sessions (id, username, csrf_token, ip_hash, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [sessionId, username, csrfToken, hashIp(ip), expiresAt.toISOString()]
  );

  return {
    cookieHeader: buildSessionCookie(rawToken, request),
    csrfToken,
  };
}

function extractVerifiedTokenId(request: Request): string | null {
  const { sessionSecret } = getServerConfig();
  if (sessionSecret.length < 32) return null;
  const cookies = parseCookies(request.headers.get('cookie'));
  const value = cookies.get(SESSION_COOKIE_NAME);
  if (!value) return null;

  const dotIdx = value.indexOf('.');
  if (dotIdx <= 0) return null;
  const rawToken = value.slice(0, dotIdx);
  const providedSig = value.slice(dotIdx + 1);
  if (!/^[a-f0-9]{64}$/.test(rawToken) || !/^[a-f0-9]{64}$/.test(providedSig)) {
    return null;
  }

  const expectedSig = signToken(rawToken, sessionSecret);
  if (!constantTimeEqualString(providedSig, expectedSig)) {
    return null;
  }

  return sha256Hex(rawToken);
}

export async function getAuthenticatedSession(
  request: Request
): Promise<AuthenticatedSession | null> {
  const sessionId = extractVerifiedTokenId(request);
  if (!sessionId) return null;

  const result = await dbQuery<{
    id: string;
    username: string;
    csrf_token: string;
  }>(
    `SELECT id, username, csrf_token
     FROM admin_sessions
     WHERE id = $1 AND expires_at > NOW()
     LIMIT 1`,
    [sessionId]
  );

  const row = result.rows[0];
  if (!row) return null;

  return {
    sessionId: row.id,
    username: row.username,
    csrfToken: row.csrf_token,
  };
}

export async function destroyAdminSession(request: Request): Promise<string> {
  const sessionId = extractVerifiedTokenId(request);
  if (sessionId) {
    try {
      await dbQuery('DELETE FROM admin_sessions WHERE id = $1', [sessionId]);
    } catch {
      return buildClearSessionCookie(request);
    }
  }
  return buildClearSessionCookie(request);
}

export function verifyRequestOrigin(request: Request): boolean {
  const { trustProxy } = getServerConfig();
  const url = new URL(request.url);
  const forwardedHost = trustProxy
    ? request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() || null
    : null;
  const forwardedProto = trustProxy
    ? request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || null
    : null;
  const host = forwardedHost ?? request.headers.get('host') ?? url.host;
  const proto = forwardedProto ?? url.protocol.replace(':', '');
  const expectedOrigin = `${proto}://${host}`.toLowerCase();

  const originHeader = request.headers.get('origin');
  if (originHeader) {
    return originHeader.toLowerCase() === expectedOrigin;
  }

  const refererHeader = request.headers.get('referer');
  if (refererHeader) {
    try {
      return new URL(refererHeader).origin.toLowerCase() === expectedOrigin;
    } catch {
      return false;
    }
  }

  return false;
}

export function verifyCsrf(request: Request, session: AuthenticatedSession): boolean {
  if (!verifyRequestOrigin(request)) return false;
  const provided = request.headers.get('x-csrf-token')?.trim() ?? '';
  if (!provided) return false;
  return constantTimeEqualString(provided, session.csrfToken);
}

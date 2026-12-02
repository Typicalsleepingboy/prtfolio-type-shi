import type { APIRoute } from 'astro';
import {
  createAdminSession,
  matchesSecretPath,
  verifyAdminCredentials,
  verifyRequestOrigin,
} from '../../../lib/auth';
import { DatabaseUnavailableError } from '../../../lib/db';
import { isAdminConfigured } from '../../../lib/env';
import { jsonResponse, notFoundResponse } from '../../../lib/http';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMITS,
  resetRateLimitKey,
} from '../../../lib/rate-limit';
import { logSecurityEvent } from '../../../lib/security-log';
import { loginSchema } from '../../../lib/validation';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);

  if (!isAdminConfigured()) {
    return notFoundResponse();
  }

  if (!verifyRequestOrigin(request)) {
    logSecurityEvent('csrf_rejected', ip, { endpoint: 'login' });
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Expected JSON request body.' }, 415);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success || !matchesSecretPath(parsed.data.secretPath)) {
    logSecurityEvent('secret_route_miss', ip, { endpoint: 'login' });
    return notFoundResponse();
  }

  const loginRate = checkRateLimit(ip, RATE_LIMITS.adminLogin);
  if (!loginRate.allowed) {
    logSecurityEvent('login_rate_limited', ip);
    return jsonResponse(
      {
        error: `Too many failed sign-in attempts. Try again in ${Math.ceil(loginRate.retryAfterSeconds / 60)} minute(s).`,
      },
      429,
      { 'Retry-After': String(loginRate.retryAfterSeconds) }
    );
  }

  const valid = verifyAdminCredentials(parsed.data.username, parsed.data.password);
  if (!valid) {
    logSecurityEvent('login_failed', ip);
    return jsonResponse({ error: 'Invalid credentials.' }, 401);
  }

  try {
    const { cookieHeader, csrfToken } = await createAdminSession(
      parsed.data.username.trim(),
      ip,
      request
    );
    resetRateLimitKey(ip, RATE_LIMITS.adminLogin.bucket);
    logSecurityEvent('login_success', ip);
    return jsonResponse(
      { ok: true, csrfToken },
      200,
      { 'Set-Cookie': cookieHeader }
    );
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return jsonResponse(
        { error: 'Service is temporarily unavailable. Please try again later.' },
        503
      );
    }
    return jsonResponse({ error: 'Unable to create session.' }, 500);
  }
};

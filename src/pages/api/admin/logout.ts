import type { APIRoute } from 'astro';
import {
  destroyAdminSession,
  getAuthenticatedSession,
  verifyCsrf,
} from '../../../lib/auth';
import { jsonResponse, notFoundResponse } from '../../../lib/http';
import { getClientIp } from '../../../lib/rate-limit';
import { logSecurityEvent } from '../../../lib/security-log';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);
  const session = await getAuthenticatedSession(request);
  if (!session) {
    return notFoundResponse();
  }

  if (!verifyCsrf(request, session)) {
    logSecurityEvent('csrf_rejected', ip, { endpoint: 'logout' });
    return jsonResponse({ error: 'Invalid security token.' }, 403);
  }

  const clearCookie = await destroyAdminSession(request);
  logSecurityEvent('logout', ip);
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearCookie });
};

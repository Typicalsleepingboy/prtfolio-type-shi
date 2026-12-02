import { defineMiddleware } from 'astro:middleware';
import { getServerConfig } from './lib/env';
import { checkRateLimit, getClientIp, RATE_LIMITS } from './lib/rate-limit';
import { logSecurityEvent } from './lib/security-log';

const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

function applySecurityHeaders(response: Response, request: Request): Response {
  const headers = new Headers(response.headers);
  headers.set('Content-Security-Policy', CSP_DIRECTIVES);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
  );
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.delete('X-Powered-By');

  const { trustProxy } = getServerConfig();
  const isHttps =
    request.url.startsWith('https:') ||
    (trustProxy && request.headers.get('x-forwarded-proto') === 'https');
  if (isHttps) {
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url } = context;
  const pathname = url.pathname;
  const isStaticAsset =
    pathname.startsWith('/_astro/') ||
    pathname.startsWith('/images/') ||
    pathname.startsWith('/cv/') ||
    pathname === '/favicon.svg';

  if (!isStaticAsset && !context.isPrerendered) {
    const ip = getClientIp(request, context.clientAddress);
    const policy = pathname.startsWith('/api/admin/')
      ? RATE_LIMITS.adminApi
      : pathname.startsWith('/api/projects/')
        ? RATE_LIMITS.publicImage
        : RATE_LIMITS.publicPage;

    const rate = checkRateLimit(ip, policy);
    if (!rate.allowed) {
      logSecurityEvent('rate_limit_exceeded', ip, {
        path: pathname,
        bucket: policy.bucket,
      });
      const isApi = pathname.startsWith('/api/');
      const body = isApi
        ? JSON.stringify({ error: 'Too many requests. Please wait before trying again.' })
        : 'Too many requests. Please try again shortly.';
      const res = new Response(body, {
        status: 429,
        headers: {
          'Content-Type': isApi ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
          'Retry-After': String(rate.retryAfterSeconds),
          'X-RateLimit-Limit': String(rate.limit),
          'X-RateLimit-Remaining': '0',
          'Cache-Control': 'no-store',
        },
      });
      return applySecurityHeaders(res, request);
    }

    const response = await next();
    const secured = applySecurityHeaders(response, request);
    secured.headers.set('X-RateLimit-Limit', String(rate.limit));
    secured.headers.set('X-RateLimit-Remaining', String(rate.remaining));
    return secured;
  }

  const response = await next();
  return applySecurityHeaders(response, request);
});

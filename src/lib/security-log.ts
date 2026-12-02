import { createHash } from 'node:crypto';
import { getServerConfig } from './env';

export type SecurityEventType =
  | 'login_success'
  | 'login_failed'
  | 'login_rate_limited'
  | 'logout'
  | 'rate_limit_exceeded'
  | 'csrf_rejected'
  | 'unauthorized_admin_api'
  | 'secret_route_miss'
  | 'project_created'
  | 'project_updated'
  | 'project_deleted';

export function hashIp(ip: string): string {
  const salt = getServerConfig().sessionSecret || 'portfolio-audit-fallback';
  return createHash('sha256').update(`${ip}:${salt}`).digest('hex').slice(0, 16);
}

export function logSecurityEvent(
  event: SecurityEventType,
  ip: string,
  meta: Record<string, string | number | boolean> = {}
): void {
  const record = {
    ts: new Date().toISOString(),
    event,
    ipHash: hashIp(ip),
    ...meta,
  };
  console.info(JSON.stringify(record));
}

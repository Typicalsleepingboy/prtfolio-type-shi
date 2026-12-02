import type { APIRoute } from 'astro';
import { getAuthenticatedSession, verifyCsrf } from '../../../../lib/auth';
import { DatabaseUnavailableError } from '../../../../lib/db';
import { jsonResponse, notFoundResponse } from '../../../../lib/http';
import { InvalidImageError, optimizeBannerToBase64 } from '../../../../lib/image';
import { createProject, listAllProjectsForAdmin } from '../../../../lib/projects-repo';
import { getClientIp } from '../../../../lib/rate-limit';
import { logSecurityEvent } from '../../../../lib/security-log';
import { projectInputSchema } from '../../../../lib/validation';

export const prerender = false;

function parseTechStackField(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      return [];
    }
  }
  return trimmed
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export const GET: APIRoute = async ({ request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);
  try {
    const session = await getAuthenticatedSession(request);
    if (!session) {
      logSecurityEvent('unauthorized_admin_api', ip, { method: 'GET', path: 'projects' });
      return notFoundResponse();
    }
    const items = await listAllProjectsForAdmin();
    return jsonResponse({ items });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return jsonResponse({ error: 'Service is temporarily unavailable.' }, 503);
    }
    return jsonResponse({ error: 'Unable to load projects.' }, 500);
  }
};

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);
  try {
    const session = await getAuthenticatedSession(request);
    if (!session) {
      logSecurityEvent('unauthorized_admin_api', ip, { method: 'POST', path: 'projects' });
      return notFoundResponse();
    }

    if (!verifyCsrf(request, session)) {
      logSecurityEvent('csrf_rejected', ip, { method: 'POST', path: 'projects' });
      return jsonResponse({ error: 'Invalid security token.' }, 403);
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return jsonResponse({ error: 'Expected multipart form data.' }, 400);
    }

    const sortRaw = String(formData.get('sortOrder') ?? '0').trim();
    const parsedInput = projectInputSchema.safeParse({
      title: String(formData.get('title') ?? ''),
      role: String(formData.get('role') ?? ''),
      description: String(formData.get('description') ?? ''),
      techStack: parseTechStackField(formData.get('techStack')),
      visitUrl: String(formData.get('visitUrl') ?? ''),
      sortOrder: Number.parseInt(sortRaw || '0', 10),
      published: String(formData.get('published') ?? 'true') !== 'false',
    });

    if (!parsedInput.success) {
      const firstIssue = parsedInput.error.issues[0];
      return jsonResponse(
        { error: firstIssue?.message ?? 'Invalid project fields.' },
        400
      );
    }

    const bannerEntry = formData.get('banner');
    if (!(bannerEntry instanceof File) || bannerEntry.size === 0) {
      return jsonResponse({ error: 'Banner image file is required.' }, 400);
    }

    const rawBuffer = Buffer.from(await bannerEntry.arrayBuffer());
    const optimized = await optimizeBannerToBase64(rawBuffer);

    const created = await createProject({
      ...parsedInput.data,
      bannerBase64: optimized.base64,
      bannerWidth: optimized.width,
      bannerHeight: optimized.height,
      bannerBytes: optimized.bytes,
    });

    logSecurityEvent('project_created', ip, { projectId: created.id, bytes: optimized.bytes });
    return jsonResponse({ project: created }, 201);
  } catch (error) {
    if (error instanceof InvalidImageError) {
      return jsonResponse({ error: error.message }, 400);
    }
    if (error instanceof DatabaseUnavailableError) {
      return jsonResponse({ error: 'Service is temporarily unavailable.' }, 503);
    }
    return jsonResponse({ error: 'Unable to save project.' }, 500);
  }
};

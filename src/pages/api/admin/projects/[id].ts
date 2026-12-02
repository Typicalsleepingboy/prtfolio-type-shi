import type { APIRoute } from 'astro';
import { getAuthenticatedSession, verifyCsrf } from '../../../../lib/auth';
import { DatabaseUnavailableError } from '../../../../lib/db';
import { jsonResponse, notFoundResponse } from '../../../../lib/http';
import { InvalidImageError, optimizeBannerToBase64 } from '../../../../lib/image';
import { deleteProject, updateProject } from '../../../../lib/projects-repo';
import { getClientIp } from '../../../../lib/rate-limit';
import { logSecurityEvent } from '../../../../lib/security-log';
import { projectInputSchema, uuidSchema } from '../../../../lib/validation';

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

export const PATCH: APIRoute = async ({ params, request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);
  try {
    const session = await getAuthenticatedSession(request);
    if (!session) {
      logSecurityEvent('unauthorized_admin_api', ip, { method: 'PATCH', path: 'projects/[id]' });
      return notFoundResponse();
    }

    if (!verifyCsrf(request, session)) {
      logSecurityEvent('csrf_rejected', ip, { method: 'PATCH', path: 'projects/[id]' });
      return jsonResponse({ error: 'Invalid security token.' }, 403);
    }

    const parsedId = uuidSchema.safeParse(params.id);
    if (!parsedId.success) {
      return jsonResponse({ error: 'Invalid project identifier.' }, 400);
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

    let banner;
    const bannerEntry = formData.get('banner');
    if (bannerEntry instanceof File && bannerEntry.size > 0) {
      const rawBuffer = Buffer.from(await bannerEntry.arrayBuffer());
      banner = await optimizeBannerToBase64(rawBuffer);
    }

    const updated = await updateProject(parsedId.data, {
      ...parsedInput.data,
      banner,
    });

    if (!updated) {
      return jsonResponse({ error: 'Project not found.' }, 404);
    }

    logSecurityEvent('project_updated', ip, { projectId: updated.id });
    return jsonResponse({ project: updated });
  } catch (error) {
    if (error instanceof InvalidImageError) {
      return jsonResponse({ error: error.message }, 400);
    }
    if (error instanceof DatabaseUnavailableError) {
      return jsonResponse({ error: 'Service is temporarily unavailable.' }, 503);
    }
    return jsonResponse({ error: 'Unable to update project.' }, 500);
  }
};

export const DELETE: APIRoute = async ({ params, request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);
  try {
    const session = await getAuthenticatedSession(request);
    if (!session) {
      logSecurityEvent('unauthorized_admin_api', ip, { method: 'DELETE', path: 'projects/[id]' });
      return notFoundResponse();
    }

    if (!verifyCsrf(request, session)) {
      logSecurityEvent('csrf_rejected', ip, { method: 'DELETE', path: 'projects/[id]' });
      return jsonResponse({ error: 'Invalid security token.' }, 403);
    }

    const parsedId = uuidSchema.safeParse(params.id);
    if (!parsedId.success) {
      return jsonResponse({ error: 'Invalid project identifier.' }, 400);
    }

    const deleted = await deleteProject(parsedId.data);
    if (!deleted) {
      return jsonResponse({ error: 'Project not found.' }, 404);
    }

    logSecurityEvent('project_deleted', ip, { projectId: parsedId.data });
    return jsonResponse({ ok: true });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return jsonResponse({ error: 'Service is temporarily unavailable.' }, 503);
    }
    return jsonResponse({ error: 'Unable to delete project.' }, 500);
  }
};

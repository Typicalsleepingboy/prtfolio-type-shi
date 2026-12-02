import type { APIRoute } from 'astro';
import { getAuthenticatedSession } from '../../../../lib/auth';
import { DatabaseUnavailableError } from '../../../../lib/db';
import { decodeWebpDataUri } from '../../../../lib/image';
import { getProjectImageById } from '../../../../lib/projects-repo';
import { uuidSchema } from '../../../../lib/validation';

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  const parsedId = uuidSchema.safeParse(params.id);
  if (!parsedId.success) {
    return new Response('Not Found', { status: 404 });
  }

  try {
    const record = await getProjectImageById(parsedId.data);
    if (!record) {
      return new Response('Not Found', { status: 404 });
    }

    if (!record.published) {
      const session = await getAuthenticatedSession(request);
      if (!session) {
        return new Response('Not Found', { status: 404 });
      }
    }

    const etag = `W/"${parsedId.data}-${record.updatedAtMs}"`;
    if (request.headers.get('if-none-match') === etag) {
      return new Response(null, {
        status: 304,
        headers: {
          ETag: etag,
          'Cache-Control': record.published
            ? 'public, max-age=31536000, immutable'
            : 'private, no-store',
        },
      });
    }

    const bytes = decodeWebpDataUri(record.bannerBase64);
    if (!bytes) {
      return new Response('Not Found', { status: 404 });
    }

    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': 'image/webp',
        'Content-Length': String(bytes.byteLength),
        ETag: etag,
        'Cache-Control': record.published
          ? 'public, max-age=31536000, immutable'
          : 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      return new Response('Service Unavailable', { status: 503 });
    }
    return new Response('Internal Server Error', { status: 500 });
  }
};

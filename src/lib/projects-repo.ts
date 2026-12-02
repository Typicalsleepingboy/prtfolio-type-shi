import { randomUUID } from 'node:crypto';
import { dbQuery } from './db';
import { slugifyTitle } from './validation';

export const PROJECTS_PAGE_SIZE = 4;

const COUNT_CACHE_TTL_MS = 30_000;
let cachedPublishedCount: { value: number; expiresAt: number } | null = null;

function invalidatePublishedCountCache(): void {
  cachedPublishedCount = null;
}

export async function countPublicProjects(): Promise<number> {
  const now = Date.now();
  if (cachedPublishedCount && now < cachedPublishedCount.expiresAt) {
    return cachedPublishedCount.value;
  }
  const countResult = await dbQuery<{ total: string }>(
    'SELECT COUNT(*)::text AS total FROM projects WHERE published = TRUE'
  );
  const total = Number.parseInt(countResult.rows[0]?.total ?? '0', 10);
  cachedPublishedCount = { value: total, expiresAt: now + COUNT_CACHE_TTL_MS };
  return total;
}

export interface ProjectRecord {
  id: string;
  title: string;
  slug: string;
  role: string;
  description: string;
  techStack: string[];
  visitUrl: string;
  bannerWidth: number;
  bannerHeight: number;
  bannerBytes: number;
  sortOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  updatedAtMs: number;
}

export interface PaginatedProjects {
  items: ProjectRecord[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ProjectImageData {
  bannerBase64: string;
  updatedAtMs: number;
  published: boolean;
}

interface ProjectRow {
  id: string;
  title: string;
  slug: string;
  role: string;
  description: string;
  tech_stack: string[];
  visit_url: string;
  banner_width: number;
  banner_height: number;
  banner_bytes: number;
  sort_order: number;
  published: boolean;
  created_at: Date;
  updated_at: Date;
}

function mapRow(row: ProjectRow): ProjectRecord {
  const updatedDate = row.updated_at instanceof Date ? row.updated_at : new Date(row.updated_at);
  const createdDate = row.created_at instanceof Date ? row.created_at : new Date(row.created_at);
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    role: row.role,
    description: row.description,
    techStack: Array.isArray(row.tech_stack) ? row.tech_stack : [],
    visitUrl: row.visit_url,
    bannerWidth: row.banner_width,
    bannerHeight: row.banner_height,
    bannerBytes: row.banner_bytes,
    sortOrder: row.sort_order,
    published: row.published,
    createdAt: createdDate.toISOString(),
    updatedAt: updatedDate.toISOString(),
    updatedAtMs: updatedDate.getTime(),
  };
}

export async function listPublicProjects(
  requestedPage: number,
  pageSize = PROJECTS_PAGE_SIZE
): Promise<PaginatedProjects> {
  const countResult = await dbQuery<{ total: string }>(
    'SELECT COUNT(*)::text AS total FROM projects WHERE published = TRUE'
  );
  const totalItems = Number.parseInt(countResult.rows[0]?.total ?? '0', 10);
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  const offset = (page - 1) * pageSize;

  const rowsResult = await dbQuery<ProjectRow>(
    `SELECT id, title, slug, role, description, tech_stack, visit_url,
            banner_width, banner_height, banner_bytes, sort_order, published,
            created_at, updated_at
     FROM projects
     WHERE published = TRUE
     ORDER BY sort_order ASC, created_at DESC
     LIMIT $1 OFFSET $2`,
    [pageSize, offset]
  );

  return {
    items: rowsResult.rows.map(mapRow),
    page,
    pageSize,
    totalItems,
    totalPages,
  };
}

export async function listAllProjectsForAdmin(): Promise<ProjectRecord[]> {
  const rowsResult = await dbQuery<ProjectRow>(
    `SELECT id, title, slug, role, description, tech_stack, visit_url,
            banner_width, banner_height, banner_bytes, sort_order, published,
            created_at, updated_at
     FROM projects
     ORDER BY sort_order ASC, created_at DESC`
  );
  return rowsResult.rows.map(mapRow);
}

export async function getProjectImageById(id: string): Promise<ProjectImageData | null> {
  const result = await dbQuery<{
    banner_base64: string;
    updated_at: Date;
    published: boolean;
  }>(
    `SELECT banner_base64, updated_at, published
     FROM projects
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  const row = result.rows[0];
  if (!row) return null;
  const updated = row.updated_at instanceof Date ? row.updated_at : new Date(row.updated_at);
  return {
    bannerBase64: row.banner_base64,
    updatedAtMs: updated.getTime(),
    published: row.published,
  };
}

export interface CreateProjectParams {
  title: string;
  role: string;
  description: string;
  techStack: string[];
  visitUrl: string;
  bannerBase64: string;
  bannerWidth: number;
  bannerHeight: number;
  bannerBytes: number;
  sortOrder: number;
  published: boolean;
}

export async function createProject(params: CreateProjectParams): Promise<ProjectRecord> {
  const id = randomUUID();
  const slug = `${slugifyTitle(params.title)}-${id.slice(0, 6)}`;

  const result = await dbQuery<ProjectRow>(
    `INSERT INTO projects (
      id, title, slug, role, description, tech_stack, visit_url,
      banner_base64, banner_width, banner_height, banner_bytes,
      sort_order, published
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING id, title, slug, role, description, tech_stack, visit_url,
              banner_width, banner_height, banner_bytes, sort_order, published,
              created_at, updated_at`,
    [
      id,
      params.title,
      slug,
      params.role,
      params.description,
      params.techStack,
      params.visitUrl,
      params.bannerBase64,
      params.bannerWidth,
      params.bannerHeight,
      params.bannerBytes,
      params.sortOrder,
      params.published,
    ]
  );

  invalidatePublishedCountCache();
  return mapRow(result.rows[0]);
}

export interface UpdateProjectParams {
  title: string;
  role: string;
  description: string;
  techStack: string[];
  visitUrl: string;
  sortOrder: number;
  published: boolean;
  banner?: {
    base64: string;
    width: number;
    height: number;
    bytes: number;
  };
}

export async function updateProject(
  id: string,
  params: UpdateProjectParams
): Promise<ProjectRecord | null> {
  if (params.banner) {
    const result = await dbQuery<ProjectRow>(
      `UPDATE projects
       SET title = $2,
           role = $3,
           description = $4,
           tech_stack = $5,
           visit_url = $6,
           sort_order = $7,
           published = $8,
           banner_base64 = $9,
           banner_width = $10,
           banner_height = $11,
           banner_bytes = $12,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, title, slug, role, description, tech_stack, visit_url,
                 banner_width, banner_height, banner_bytes, sort_order, published,
                 created_at, updated_at`,
      [
        id,
        params.title,
        params.role,
        params.description,
        params.techStack,
        params.visitUrl,
        params.sortOrder,
        params.published,
        params.banner.base64,
        params.banner.width,
        params.banner.height,
        params.banner.bytes,
      ]
    );
    invalidatePublishedCountCache();
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  }

  const result = await dbQuery<ProjectRow>(
    `UPDATE projects
     SET title = $2,
         role = $3,
         description = $4,
         tech_stack = $5,
         visit_url = $6,
         sort_order = $7,
         published = $8,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, title, slug, role, description, tech_stack, visit_url,
               banner_width, banner_height, banner_bytes, sort_order, published,
               created_at, updated_at`,
    [
      id,
      params.title,
      params.role,
      params.description,
      params.techStack,
      params.visitUrl,
      params.sortOrder,
      params.published,
    ]
  );

  invalidatePublishedCountCache();
  return result.rows[0] ? mapRow(result.rows[0]) : null;
}

export async function deleteProject(id: string): Promise<boolean> {
  const result = await dbQuery('DELETE FROM projects WHERE id = $1', [id]);
  invalidatePublishedCountCache();
  return (result.rowCount ?? 0) > 0;
}

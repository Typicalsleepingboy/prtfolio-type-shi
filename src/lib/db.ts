import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import { getServerConfig } from './env';

export class DatabaseUnavailableError extends Error {
  constructor(message = 'Database connection is not configured or unavailable.') {
    super(message);
    this.name = 'DatabaseUnavailableError';
  }
}

const VALID_SCHEMA_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/;

let poolInstance: Pool | null = null;
let poolKey = '';
let activeSchema = 'public';
let schemaInitPromise: Promise<void> | null = null;

function parseConnectionTarget(rawUrl: string): {
  connectionString: string;
  schema: string;
} {
  try {
    const parsed = new URL(rawUrl);
    const requestedSchema = (parsed.searchParams.get('schema') ?? '').trim();
    const schema = VALID_SCHEMA_PATTERN.test(requestedSchema) ? requestedSchema : 'public';
    if (parsed.searchParams.has('schema')) {
      parsed.searchParams.delete('schema');
    }
    return {
      connectionString: parsed.toString(),
      schema,
    };
  } catch {
    return {
      connectionString: rawUrl,
      schema: 'public',
    };
  }
}

function getPool(): { pool: Pool; schema: string } {
  const { databaseUrl, databaseSsl } = getServerConfig();
  if (!databaseUrl) {
    throw new DatabaseUnavailableError('DATABASE_URL is not set.');
  }

  const nextKey = `${databaseUrl}|ssl=${databaseSsl}`;
  if (poolInstance && poolKey === nextKey) {
    return { pool: poolInstance, schema: activeSchema };
  }

  const { connectionString, schema } = parseConnectionTarget(databaseUrl);
  poolKey = nextKey;
  activeSchema = schema;
  schemaInitPromise = null;

  poolInstance = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl: databaseSsl ? { rejectUnauthorized: false } : undefined,
    options: schema !== 'public' ? `-c search_path="${schema}",public` : undefined,
  });

  poolInstance.on('error', () => {
    schemaInitPromise = null;
  });

  return { pool: poolInstance, schema };
}

function buildSchemaStatements(schema: string): string[] {
  const q = `"${schema}"`;
  const statements: string[] = [];
  if (schema !== 'public') {
    statements.push(`CREATE SCHEMA IF NOT EXISTS ${q}`);
  }
  statements.push(
    `CREATE TABLE IF NOT EXISTS ${q}.projects (
      id TEXT PRIMARY KEY,
      title VARCHAR(140) NOT NULL,
      slug VARCHAR(160) UNIQUE NOT NULL,
      role VARCHAR(120) NOT NULL,
      description TEXT NOT NULL,
      tech_stack TEXT[] NOT NULL DEFAULT '{}',
      visit_url TEXT NOT NULL DEFAULT '',
      banner_base64 TEXT NOT NULL,
      banner_width INTEGER NOT NULL,
      banner_height INTEGER NOT NULL,
      banner_bytes INTEGER NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      published BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_projects_public_page
      ON ${q}.projects (published, sort_order ASC, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS ${q}.admin_sessions (
      id TEXT PRIMARY KEY,
      username VARCHAR(80) NOT NULL,
      csrf_token TEXT NOT NULL,
      ip_hash TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires
      ON ${q}.admin_sessions (expires_at)`,
    `CREATE TABLE IF NOT EXISTS ${q}.github_activity_cache (
      username TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`
  );
  return statements;
}

export async function ensureSchema(): Promise<void> {
  const { pool, schema } = getPool();
  if (!schemaInitPromise) {
    schemaInitPromise = (async () => {
      for (const sql of buildSchemaStatements(schema)) {
        await pool.query(sql);
      }
    })().catch((error) => {
      schemaInitPromise = null;
      throw new DatabaseUnavailableError(
        error instanceof Error ? error.message : 'Unable to initialize database schema.'
      );
    });
  }
  await schemaInitPromise;
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  await ensureSchema();
  const { pool } = getPool();
  try {
    return await pool.query<T>(sql, params);
  } catch (error) {
    if (error instanceof DatabaseUnavailableError) {
      throw error;
    }
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : '';
    if (pgCode.startsWith('08') || pgCode === 'ECONNREFUSED' || pgCode === 'ENOTFOUND') {
      throw new DatabaseUnavailableError('PostgreSQL server is unreachable.');
    }
    throw error;
  }
}

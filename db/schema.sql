CREATE TABLE IF NOT EXISTS projects (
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
);

CREATE INDEX IF NOT EXISTS idx_projects_public_page
  ON projects (published, sort_order ASC, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  username VARCHAR(80) NOT NULL,
  csrf_token TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires
  ON admin_sessions (expires_at);

CREATE TABLE IF NOT EXISTS github_activity_cache (
  username TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


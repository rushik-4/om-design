-- OM Designs database (SQLite). To use MySQL/PostgreSQL, keep the same tables and columns.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, phone TEXT DEFAULT '',
  pw_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer', active INTEGER NOT NULL DEFAULT 1,
  created INTEGER NOT NULL, logins INTEGER NOT NULL DEFAULT 0, last_login INTEGER
);
CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template_id TEXT NOT NULL, slug TEXT UNIQUE, status TEXT NOT NULL DEFAULT 'draft', tier TEXT,
  data TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_inv_user ON invitations(user_id);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY, no TEXT, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  inv_id TEXT REFERENCES invitations(id) ON DELETE SET NULL, pkg TEXT, tier TEXT, pkg_name TEXT,
  amount INTEGER NOT NULL, base INTEGER, disc INTEGER DEFAULT 0, coupon TEXT DEFAULT '',
  method TEXT NOT NULL, status TEXT NOT NULL, ref TEXT DEFAULT '', test INTEGER DEFAULT 0,
  t INTEGER NOT NULL, extra TEXT DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_pay_user ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_pay_inv ON payments(inv_id);
CREATE TABLE IF NOT EXISTS templates (id TEXT PRIMARY KEY, config TEXT NOT NULL);      -- designs made in the admin studio
CREATE TABLE IF NOT EXISTS tpl_overrides (id TEXT PRIMARY KEY, data TEXT NOT NULL);    -- rename / tier / hide a built-in design
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);       -- packages, coupons, payment methods
CREATE TABLE IF NOT EXISTS logs (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, type TEXT, ref TEXT, user_id TEXT, ip TEXT);
CREATE TABLE IF NOT EXISTS uploads (id TEXT PRIMARY KEY, user_id TEXT, url TEXT, size INTEGER, t INTEGER);

CREATE TABLE IF NOT EXISTS resets (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, phone TEXT, message TEXT, t INTEGER, done INTEGER DEFAULT 0);

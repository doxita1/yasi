CREATE TABLE progress (
  owner TEXT NOT NULL,
  k TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (owner, k)
);
CREATE TABLE attempts (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  value TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (owner, id)
);
CREATE TABLE drafts (
  owner TEXT NOT NULL,
  k TEXT NOT NULL,
  text TEXT NOT NULL,
  revision INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner, k)
);
CREATE TABLE draft_conflicts (
  owner TEXT NOT NULL,
  k TEXT NOT NULL,
  id TEXT NOT NULL,
  text TEXT NOT NULL,
  base_revision INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner, k, id)
);
CREATE TABLE recordings (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  type TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  object_key TEXT NOT NULL,
  PRIMARY KEY (owner, id)
);
CREATE TABLE ai_selection (
  owner TEXT PRIMARY KEY NOT NULL,
  provider TEXT NOT NULL
);
CREATE TABLE ai_config (
  owner TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  deep_model TEXT,
  secret TEXT,
  reasoning_effort TEXT NOT NULL DEFAULT 'auto',
  fast_mode INTEGER NOT NULL DEFAULT 0,
  base_url TEXT,
  PRIMARY KEY (owner, provider),
  CONSTRAINT ai_config_reasoning_effort_check CHECK (reasoning_effort IN ('auto', 'low', 'medium', 'high', 'xhigh', 'max')),
  CONSTRAINT ai_config_fast_mode_check CHECK (fast_mode IN (0, 1))
);
CREATE TABLE IF NOT EXISTS notification_config (
  owner TEXT PRIMARY KEY NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0,
  channel TEXT NOT NULL DEFAULT 'resend',
  email TEXT,
  from_email TEXT,
  send_time TEXT NOT NULL DEFAULT '08:30',
  timezone TEXT NOT NULL DEFAULT 'Asia/Shanghai',
  days_json TEXT NOT NULL DEFAULT '[1,2,3,4,5,6,0]',
  sections_json TEXT NOT NULL,
  secret TEXT,
  cron_token_hash TEXT,
  last_sent_date TEXT,
  last_status TEXT,
  last_error TEXT,
  updated_at TEXT NOT NULL,
  site_origin TEXT
);
CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY NOT NULL,
  owner TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  channel TEXT NOT NULL,
  status TEXT NOT NULL,
  subject TEXT NOT NULL,
  detail TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS notification_cron_token_idx ON notification_config (cron_token_hash);
CREATE INDEX IF NOT EXISTS notification_enabled_idx ON notification_config (enabled, owner);
CREATE INDEX IF NOT EXISTS notification_log_owner_idx ON notification_logs (owner, sent_at);
CREATE TABLE IF NOT EXISTS local_accounts (
  account_id TEXT PRIMARY KEY NOT NULL,
  username TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT 'forest',
  password_hash TEXT NOT NULL,
  created_by_host TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS local_accounts_username_unique ON local_accounts (username);
CREATE TABLE IF NOT EXISTS account_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_used_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS account_sessions_account_idx ON account_sessions (account_id, expires_at);
CREATE TABLE IF NOT EXISTS account_profiles (
  owner TEXT PRIMARY KEY NOT NULL,
  display_name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT 'forest',
  updated_at TEXT NOT NULL
);

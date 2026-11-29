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

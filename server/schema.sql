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
CREATE TABLE IF NOT EXISTS host_users (
  host_user_id TEXT PRIMARY KEY NOT NULL,
  email TEXT,
  full_name TEXT,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  last_ip_country TEXT,
  login_count INTEGER NOT NULL DEFAULT 1,
  last_active_owner TEXT
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_events (
  id TEXT PRIMARY KEY NOT NULL,
  event_type TEXT NOT NULL,
  actor_owner TEXT,
  host_user_id TEXT,
  email TEXT,
  username TEXT,
  detail TEXT,
  country TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS site_access_settings (
  id TEXT PRIMARY KEY NOT NULL CHECK(id='global'),
  whitelist_enabled INTEGER NOT NULL DEFAULT 0 CHECK(whitelist_enabled IN (0,1)),
  blocked_message TEXT NOT NULL DEFAULT '',
  updated_by TEXT,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS site_whitelist (
  id TEXT PRIMARY KEY NOT NULL,
  entry_type TEXT NOT NULL CHECK(entry_type IN ('email','username')),
  identifier TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  added_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS host_users_email_idx ON host_users (email);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS host_users_last_seen_at_idx ON host_users (last_seen_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_events_created_at_idx ON auth_events (created_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_events_event_type_created_at_idx ON auth_events (event_type,created_at);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS site_whitelist_entry_type_identifier_idx ON site_whitelist (entry_type,identifier);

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
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY NOT NULL,
  owner TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  channel TEXT NOT NULL,
  status TEXT NOT NULL,
  subject TEXT NOT NULL,
  detail TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS notification_cron_token_idx ON notification_config (cron_token_hash);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS notification_enabled_idx ON notification_config (enabled, owner);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS notification_log_owner_idx ON notification_logs (owner, sent_at);

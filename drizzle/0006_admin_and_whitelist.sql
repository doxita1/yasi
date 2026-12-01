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

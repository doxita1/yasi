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
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS local_accounts_username_unique ON local_accounts (username);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS account_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_used_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS account_sessions_account_idx ON account_sessions (account_id, expires_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS account_profiles (
  owner TEXT PRIMARY KEY NOT NULL,
  display_name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT 'forest',
  updated_at TEXT NOT NULL
);

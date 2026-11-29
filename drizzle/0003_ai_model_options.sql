-- SQLite has no ADD COLUMN IF NOT EXISTS. Rebuild within the migration
-- transaction so a fresh, partially upgraded or already upgraded table works.
CREATE TABLE `ai_config_wave9` (
  `owner` text NOT NULL,
  `provider` text NOT NULL,
  `model` text NOT NULL,
  `secret` text,
  `deep_model` text,
  `reasoning_effort` text NOT NULL DEFAULT 'auto',
  `fast_mode` integer NOT NULL DEFAULT 0,
  PRIMARY KEY (`owner`, `provider`),
  CONSTRAINT `ai_config_reasoning_effort_check` CHECK (`reasoning_effort` IN ('auto', 'low', 'medium', 'high', 'xhigh', 'max')),
  CONSTRAINT `ai_config_fast_mode_check` CHECK (`fast_mode` IN (0, 1))
);
--> statement-breakpoint
-- SQLite resolves each name to its first occurrence in the subquery. The
-- trailing defaults therefore supply only missing columns. Copy secret verbatim.
INSERT INTO `ai_config_wave9` (owner, provider, model, secret, deep_model, reasoning_effort, fast_mode)
SELECT owner, provider, model, secret, deep_model,
       COALESCE(reasoning_effort, 'auto'), COALESCE(fast_mode, 0)
FROM (SELECT ai_config.*, 'auto' AS reasoning_effort, 0 AS fast_mode FROM ai_config);
--> statement-breakpoint
DROP TABLE `ai_config`;
--> statement-breakpoint
ALTER TABLE `ai_config_wave9` RENAME TO `ai_config`;

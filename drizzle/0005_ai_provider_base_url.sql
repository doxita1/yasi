-- The migration runner wraps the rebuild in a transaction, as in 0003.
CREATE TABLE `ai_config_wave22` (
  `owner` text NOT NULL,
  `provider` text NOT NULL,
  `model` text NOT NULL,
  `secret` text,
  `deep_model` text,
  `reasoning_effort` text NOT NULL DEFAULT 'auto',
  `fast_mode` integer NOT NULL DEFAULT 0,
  `base_url` text,
  PRIMARY KEY (`owner`, `provider`),
  CONSTRAINT `ai_config_reasoning_effort_check` CHECK (`reasoning_effort` IN ('auto', 'low', 'medium', 'high', 'xhigh', 'max')),
  CONSTRAINT `ai_config_fast_mode_check` CHECK (`fast_mode` IN (0, 1))
);
--> statement-breakpoint
-- On repeat runs the existing base_url precedes the fallback of the same name.
INSERT INTO `ai_config_wave22` (owner, provider, model, secret, deep_model, reasoning_effort, fast_mode, base_url)
SELECT owner, provider, model, secret, deep_model, reasoning_effort, fast_mode, base_url
FROM (SELECT ai_config.*, NULL AS base_url FROM ai_config);
--> statement-breakpoint
DROP TABLE `ai_config`;
--> statement-breakpoint
ALTER TABLE `ai_config_wave22` RENAME TO `ai_config`;

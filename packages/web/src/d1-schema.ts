// Generated from migrations-d1/0000_init.sql — applied once per worker start (idempotent).
import { TABELAS } from './api/routes/subscricoes-tabelas';
export const schemaStatements: string[] = [...TABELAS,
 "CREATE TABLE IF NOT EXISTS `project_ledger` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`quote_id` text NOT NULL,\n\t`kind` text NOT NULL,\n\t`category` text NOT NULL,\n\t`period` text DEFAULT 'development' NOT NULL,\n\t`description` text NOT NULL,\n\t`amount_cents` integer NOT NULL,\n\t`date` text NOT NULL,\n\t`created_at` integer NOT NULL,\n\tFOREIGN KEY (`quote_id`) REFERENCES `quotes`(`id`) ON UPDATE no action ON DELETE no action\n);",
 "CREATE TABLE IF NOT EXISTS `pricing_settings` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`data` text NOT NULL,\n\t`updated_at` integer NOT NULL\n);",
 "CREATE TABLE IF NOT EXISTS `proposal_shares` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`quote_id` text,\n\t`token_hash` text NOT NULL,\n\t`snapshot` text NOT NULL,\n\t`expires_at` integer NOT NULL,\n\t`revoked_at` integer,\n\t`created_at` integer NOT NULL,\n\tFOREIGN KEY (`quote_id`) REFERENCES `quotes`(`id`) ON UPDATE no action ON DELETE no action\n);",
 "CREATE UNIQUE INDEX IF NOT EXISTS `proposal_shares_token_hash_unique` ON `proposal_shares` (`token_hash`);",
 "CREATE TABLE IF NOT EXISTS `quotes` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`reference` text NOT NULL,\n\t`data` text NOT NULL,\n\t`created_at` integer NOT NULL,\n\t`updated_at` integer NOT NULL,\n\t`revision` integer DEFAULT 1 NOT NULL\n);",
 "CREATE TABLE IF NOT EXISTS `account` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`account_id` text NOT NULL,\n\t`provider_id` text NOT NULL,\n\t`user_id` text NOT NULL,\n\t`access_token` text,\n\t`refresh_token` text,\n\t`id_token` text,\n\t`access_token_expires_at` integer,\n\t`refresh_token_expires_at` integer,\n\t`scope` text,\n\t`password` text,\n\t`created_at` integer NOT NULL,\n\t`updated_at` integer NOT NULL,\n\tFOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade\n);",
 "CREATE INDEX IF NOT EXISTS `account_userId_idx` ON `account` (`user_id`);",
 "CREATE TABLE IF NOT EXISTS `session` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`expires_at` integer NOT NULL,\n\t`token` text NOT NULL,\n\t`created_at` integer NOT NULL,\n\t`updated_at` integer NOT NULL,\n\t`ip_address` text,\n\t`user_agent` text,\n\t`user_id` text NOT NULL,\n\tFOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade\n);",
 "CREATE UNIQUE INDEX IF NOT EXISTS `session_token_unique` ON `session` (`token`);",
 "CREATE INDEX IF NOT EXISTS `session_userId_idx` ON `session` (`user_id`);",
 "CREATE TABLE IF NOT EXISTS `user` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`name` text NOT NULL,\n\t`email` text NOT NULL,\n\t`email_verified` integer DEFAULT false NOT NULL,\n\t`image` text,\n\t`created_at` integer NOT NULL,\n\t`updated_at` integer NOT NULL\n);",
 "CREATE UNIQUE INDEX IF NOT EXISTS `user_email_unique` ON `user` (`email`);",
 "CREATE TABLE IF NOT EXISTS `verification` (\n\t`id` text PRIMARY KEY NOT NULL,\n\t`identifier` text NOT NULL,\n\t`value` text NOT NULL,\n\t`expires_at` integer NOT NULL,\n\t`created_at` integer NOT NULL,\n\t`updated_at` integer NOT NULL\n);",
 "CREATE INDEX IF NOT EXISTS `verification_identifier_idx` ON `verification` (`identifier`);",
 "CREATE TABLE IF NOT EXISTS `app_secrets` (`name` text PRIMARY KEY NOT NULL, `value` text NOT NULL);",
 "CREATE TABLE IF NOT EXISTS `photo_houses` (`name` text PRIMARY KEY NOT NULL, `rooms` text NOT NULL, `updated_at` integer NOT NULL);",
 "CREATE TABLE IF NOT EXISTS `photos` (`id` text PRIMARY KEY NOT NULL, `house` text NOT NULL, `room` text NOT NULL, `name` text NOT NULL, `mime` text NOT NULL, `w` integer, `h` integer, `size` integer, `ai_room` text, `ai_conf` real, `data` blob NOT NULL, `created_at` integer NOT NULL);",
 "CREATE TABLE IF NOT EXISTS `page_events` (`id` integer PRIMARY KEY AUTOINCREMENT, `ts` integer NOT NULL, `vid` text NOT NULL, `kind` text NOT NULL, `path` text NOT NULL, `title` text, `ref` text, `src` text, `utm_m` text, `utm_c` text, `country` text, `device` text, `lang` text, `extra` text, `secs` integer);",
 "CREATE INDEX IF NOT EXISTS `page_events_ts_idx` ON `page_events` (`ts`);",
 "CREATE INDEX IF NOT EXISTS `photos_house_idx` ON `photos` (`house`);"
];

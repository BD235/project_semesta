CREATE TABLE `admin_audit_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`admin_email` text NOT NULL,
	`action` text NOT NULL,
	`target_resource` text NOT NULL,
	`details` text,
	`ip_address` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_logs_action_idx` ON `admin_audit_logs` (`action`);--> statement-breakpoint
CREATE INDEX `audit_logs_created_idx` ON `admin_audit_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `download_entitlements` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` integer NOT NULL,
	`token_hash` text NOT NULL,
	`max_downloads` integer DEFAULT 5 NOT NULL,
	`download_count` integer DEFAULT 0 NOT NULL,
	`expires_at` text NOT NULL,
	`is_revoked` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `entitlements_token_hash_idx` ON `download_entitlements` (`token_hash`);--> statement-breakpoint
CREATE INDEX `entitlements_order_lookup_idx` ON `download_entitlements` (`order_id`);--> statement-breakpoint
CREATE TABLE `download_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`entitlement_id` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`downloaded_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`entitlement_id`) REFERENCES `download_entitlements`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `download_logs_entitlement_idx` ON `download_logs` (`entitlement_id`);--> statement-breakpoint
CREATE TABLE `email_outbox` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`recipient_email` text NOT NULL,
	`subject` text NOT NULL,
	`html_body` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`retry_count` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`sent_at` text
);
--> statement-breakpoint
CREATE INDEX `email_outbox_status_idx` ON `email_outbox` (`status`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_code` text NOT NULL,
	`score_id` integer NOT NULL,
	`customer_email` text NOT NULL,
	`customer_whatsapp` text,
	`gross_amount` integer NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`payment_method` text DEFAULT 'qris',
	`payment_provider` text DEFAULT 'midtrans',
	`provider_transaction_id` text,
	`qris_payload` text,
	`expires_at` text NOT NULL,
	`paid_at` text,
	`refunded_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`score_id`) REFERENCES `scores`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `orders_code_idx` ON `orders` (`order_code`);--> statement-breakpoint
CREATE INDEX `orders_status_lookup_idx` ON `orders` (`customer_email`,`score_id`,`payment_status`);--> statement-breakpoint
CREATE INDEX `orders_created_time_idx` ON `orders` (`created_at`);--> statement-breakpoint
CREATE TABLE `scores` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`title_normalized` text NOT NULL,
	`composer` text NOT NULL,
	`composer_normalized` text NOT NULL,
	`arranger` text,
	`liturgical_season` text NOT NULL,
	`song_category` text NOT NULL,
	`notation_format` text NOT NULL,
	`key_signature` text NOT NULL,
	`page_count` integer DEFAULT 1 NOT NULL,
	`description` text,
	`price` integer DEFAULT 0 NOT NULL,
	`is_free` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`cover_image_path` text,
	`preview_locked_image_path` text,
	`sample_audio_path` text,
	`master_pdf_path` text NOT NULL,
	`copyright_notice` text NOT NULL,
	`license_terms` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `scores_slug_idx` ON `scores` (`slug`);--> statement-breakpoint
CREATE INDEX `scores_filter_idx` ON `scores` (`status`,`liturgical_season`,`song_category`,`notation_format`);--> statement-breakpoint
CREATE INDEX `scores_search_title_idx` ON `scores` (`title_normalized`);--> statement-breakpoint
CREATE INDEX `scores_search_composer_idx` ON `scores` (`composer_normalized`);--> statement-breakpoint
CREATE TABLE `transcription_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`request_code` text NOT NULL,
	`service_type` text NOT NULL,
	`client_name` text NOT NULL,
	`client_whatsapp` text NOT NULL,
	`notes` text,
	`attachment_paths` text,
	`status` text DEFAULT 'review' NOT NULL,
	`quoted_amount` integer,
	`estimated_days` integer,
	`admin_notes` text,
	`result_file_path` text,
	`result_token_hash` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `services_code_idx` ON `transcription_requests` (`request_code`);--> statement-breakpoint
CREATE INDEX `services_status_idx` ON `transcription_requests` (`status`);--> statement-breakpoint
CREATE TABLE `webhook_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`provider` text NOT NULL,
	`event_id` text NOT NULL,
	`order_code` text NOT NULL,
	`event_type` text NOT NULL,
	`raw_payload` text NOT NULL,
	`is_processed` integer DEFAULT true NOT NULL,
	`processed_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `webhook_events_provider_event_idx` ON `webhook_events` (`provider`,`event_id`);--> statement-breakpoint
CREATE INDEX `webhook_events_order_idx` ON `webhook_events` (`order_code`);
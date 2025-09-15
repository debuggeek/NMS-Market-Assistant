CREATE TABLE `route_bookmark_notes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bookmark_id` integer NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`note_type` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`bookmark_id`) REFERENCES `route_bookmarks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `route_bookmarks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`route_id` text NOT NULL,
	`route_type` text NOT NULL,
	`user_id` text,
	`session_id` text,
	`name` text NOT NULL,
	`description` text,
	`tags` text,
	`start_system_id` integer NOT NULL,
	`end_system_id` integer NOT NULL,
	`item_ids` text NOT NULL,
	`total_profit` real NOT NULL,
	`total_distance` real NOT NULL,
	`efficiency` real NOT NULL,
	`estimated_travel_time` real NOT NULL,
	`cargo_capacity` integer NOT NULL,
	`max_jumps` integer NOT NULL,
	`risk_level` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`is_favorite` integer DEFAULT false NOT NULL,
	`times_used` integer DEFAULT 0 NOT NULL,
	`last_used_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_bookmark_notes_bookmark_id` ON `route_bookmark_notes` (`bookmark_id`);--> statement-breakpoint
CREATE INDEX `idx_bookmark_notes_note_type` ON `route_bookmark_notes` (`note_type`);--> statement-breakpoint
CREATE INDEX `idx_bookmark_notes_is_active` ON `route_bookmark_notes` (`is_active`);--> statement-breakpoint
CREATE INDEX `idx_bookmarks_route_id` ON `route_bookmarks` (`route_id`);--> statement-breakpoint
CREATE INDEX `idx_bookmarks_user_id` ON `route_bookmarks` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_bookmarks_session_id` ON `route_bookmarks` (`session_id`);--> statement-breakpoint
CREATE INDEX `idx_bookmarks_start_system` ON `route_bookmarks` (`start_system_id`);--> statement-breakpoint
CREATE INDEX `idx_bookmarks_end_system` ON `route_bookmarks` (`end_system_id`);--> statement-breakpoint
CREATE INDEX `idx_bookmarks_is_active` ON `route_bookmarks` (`is_active`);--> statement-breakpoint
CREATE INDEX `idx_bookmarks_is_favorite` ON `route_bookmarks` (`is_favorite`);--> statement-breakpoint
CREATE INDEX `idx_bookmarks_created_at` ON `route_bookmarks` (`created_at`);
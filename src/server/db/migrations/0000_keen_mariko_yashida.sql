CREATE TABLE `systems` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`signal_booster_coords` text,
	`portal_address` text,
	`galactic_coord_x` integer,
	`galactic_coord_y` integer,
	`galactic_coord_z` integer,
	`economy_type` text NOT NULL,
	`economy_strength` integer NOT NULL,
	`economy_buy_modifier` real,
	`economy_sell_modifier` real,
	`conflict_level` integer,
	`galaxy` text DEFAULT 'Euclid' NOT NULL,
	`region` text,
	`discovered_by` text,
	`is_outlaw_system` integer DEFAULT false NOT NULL,
	`has_space_station` integer DEFAULT true NOT NULL,
	`has_trading_posts` integer DEFAULT true NOT NULL,
	`notes` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `prices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` integer NOT NULL,
	`system_id` integer NOT NULL,
	`buy_price` integer,
	`sell_price` integer,
	`station_type` text NOT NULL,
	`price_modifier_used` real,
	`tier_effect_applied` real,
	`supply_level` text,
	`demand_level` text,
	`quantity_available` integer,
	`data_source` text NOT NULL,
	`reliability` integer DEFAULT 100 NOT NULL,
	`reported_by` text,
	`observed_at` integer NOT NULL,
	`expires_at` integer,
	`profit_margin` real,
	`profit_per_unit` integer,
	`notes` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`system_id`) REFERENCES `systems`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`base_value` integer NOT NULL,
	`category` text NOT NULL,
	`rarity_tier` integer NOT NULL,
	`stack_size` integer DEFAULT 1 NOT NULL,
	`description` text,
	`game_id` text,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `systems_name_idx` ON `systems` (`name`);--> statement-breakpoint
CREATE INDEX `systems_economy_type_idx` ON `systems` (`economy_type`);--> statement-breakpoint
CREATE INDEX `systems_economy_strength_idx` ON `systems` (`economy_strength`);--> statement-breakpoint
CREATE INDEX `systems_galaxy_idx` ON `systems` (`galaxy`);--> statement-breakpoint
CREATE INDEX `systems_outlaw_idx` ON `systems` (`is_outlaw_system`);--> statement-breakpoint
CREATE INDEX `systems_coords_idx` ON `systems` (`galactic_coord_x`,`galactic_coord_y`,`galactic_coord_z`);--> statement-breakpoint
CREATE INDEX `systems_active_idx` ON `systems` (`is_active`);--> statement-breakpoint
CREATE INDEX `prices_item_system_idx` ON `prices` (`item_id`,`system_id`);--> statement-breakpoint
CREATE INDEX `prices_item_idx` ON `prices` (`item_id`);--> statement-breakpoint
CREATE INDEX `prices_system_idx` ON `prices` (`system_id`);--> statement-breakpoint
CREATE INDEX `prices_observed_at_idx` ON `prices` (`observed_at`);--> statement-breakpoint
CREATE INDEX `prices_station_type_idx` ON `prices` (`station_type`);--> statement-breakpoint
CREATE INDEX `prices_buy_price_idx` ON `prices` (`buy_price`);--> statement-breakpoint
CREATE INDEX `prices_sell_price_idx` ON `prices` (`sell_price`);--> statement-breakpoint
CREATE INDEX `prices_profit_margin_idx` ON `prices` (`profit_margin`);--> statement-breakpoint
CREATE INDEX `prices_active_idx` ON `prices` (`is_active`);--> statement-breakpoint
CREATE INDEX `prices_data_source_idx` ON `prices` (`data_source`);--> statement-breakpoint
CREATE UNIQUE INDEX `items_name_unique` ON `items` (`name`);--> statement-breakpoint
CREATE INDEX `items_name_idx` ON `items` (`name`);--> statement-breakpoint
CREATE INDEX `items_category_idx` ON `items` (`category`);--> statement-breakpoint
CREATE INDEX `items_rarity_idx` ON `items` (`rarity_tier`);--> statement-breakpoint
CREATE INDEX `items_active_idx` ON `items` (`is_active`);
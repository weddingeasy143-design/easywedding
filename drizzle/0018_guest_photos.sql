-- Guest photo album (2026-11): guests add photos through a private
-- link/QR; a photo joins the album only after the couple approves it.
ALTER TABLE albums ADD COLUMN guest_token text;
--> statement-breakpoint
ALTER TABLE albums ADD COLUMN guest_enabled integer NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE UNIQUE INDEX idx_albums_guest_token ON albums(guest_token);
--> statement-breakpoint
CREATE TABLE guest_photos (
	`id` text PRIMARY KEY NOT NULL,
	`album_id` text NOT NULL,
	`r2_key` text NOT NULL,
	`guest_name` text,
	`status` text NOT NULL DEFAULT 'pending',
	`album_photo_id` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX idx_guest_photos_album ON guest_photos(album_id, status);

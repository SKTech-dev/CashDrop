CREATE TABLE "accepted_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"estimated_value" integer NOT NULL,
	"condition_notes" text NOT NULL,
	"image_url" text DEFAULT '/images/default-item.svg' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "accepted_items_active_idx" ON "accepted_items" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "accepted_items_category_idx" ON "accepted_items" USING btree ("category");
--> statement-breakpoint
INSERT INTO "accepted_items" ("name", "category", "estimated_value", "condition_notes", "image_url", "is_active") VALUES
  ('Casio fx-991EX Scientific Calculator', 'Calculators', 5000, 'Original Casio only, working display & buttons, with slide cover.', '/images/default-item.svg', true),
  ('Casio fx-991CW Scientific Calculator', 'Calculators', 6000, 'Original Casio only, clean LCD screen & protective cover.', '/images/default-item.svg', true),
  ('Casio fx-991ES Plus / fx-570EX', 'Calculators', 3500, 'Original unit with responsive keys and working solar/battery power.', '/images/default-item.svg', true),
  ('Apple AirPods (2nd / 3rd Gen)', 'Audio', 18000, 'Authentic Apple only, charging case included, Find My turned OFF.', '/images/default-item.svg', true),
  ('Apple AirPods Pro (1st / 2nd Gen)', 'Audio', 26000, 'Original unit with working ANC, clean tips, Find My turned OFF.', '/images/default-item.svg', true),
  ('JBL Go 3 / Go 4 Portable Speaker', 'Audio', 7000, 'Original JBL only, clean grille, working Bluetooth & Type-C port.', '/images/default-item.svg', true),
  ('JBL Flip 5 / Flip 6 Speaker', 'Audio', 18000, 'Original JBL with distortion-free bass and strong battery hold.', '/images/default-item.svg', true),
  ('Sony WH-CH520 / Anker Soundcore Headphones', 'Audio', 9000, 'Clean ear cushions, unbroken headband, working Bluetooth & mic.', '/images/default-item.svg', true),
  ('Xiaomi / Redmi / Soundcore Wireless Earbuds', 'Audio', 4500, 'Both buds + charging case working properly, clean condition.', '/images/default-item.svg', true),
  ('Anker / Baseus / Xiaomi 20,000mAh Power Bank', 'Tech & PC', 6500, 'Original fast-charge / PD unit, zero battery swelling, all ports working.', '/images/default-item.svg', true),
  ('Mechanical Keyboard (Keychron / Redragon / RK)', 'Tech & PC', 8500, 'All switches & keycaps intact, USB cable/dongle included.', '/images/default-item.svg', true),
  ('Logitech G304 / MX Master / Razer Wireless Mouse', 'Tech & PC', 6500, 'Original mouse with USB receiver, zero double-click issues.', '/images/default-item.svg', true),
  ('External SSD / Portable HDD (1TB)', 'Tech & PC', 12000, 'Samsung/SanDisk/WD/Seagate, 100% drive health verified on laptop.', '/images/default-item.svg', true),
  ('PS4 DualShock / Xbox Wireless Controller', 'Tech & PC', 8000, 'Original controller only, no analog stick drift, working triggers.', '/images/default-item.svg', true),
  ('Wacom / Huion Drawing Tablet', 'Tech & PC', 9000, 'Includes stylus pen & USB cable, scratch-free active surface.', '/images/default-item.svg', true),
  ('Amazfit / Xiaomi Smart Watch / Band', 'Tech & PC', 7500, 'Charger included, screen scratch-free, unpaired from previous phone.', '/images/default-item.svg', true),
  ('Raspberry Pi 4 / Complete Arduino Kit', 'Engineering & Hostel', 9000, 'Working board tested with power, intact pins/sensors & box.', '/images/default-item.svg', true),
  ('Acoustic Guitar (Yamaha / Cort)', 'Engineering & Hostel', 16000, 'Straight neck, zero body cracks, all 6 tuning pegs & strings intact.', '/images/default-item.svg', true);
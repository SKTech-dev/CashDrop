ALTER TABLE "accepted_items" DROP COLUMN IF EXISTS "estimated_value";
--> statement-breakpoint
ALTER TABLE "accepted_items" DROP COLUMN IF EXISTS "condition_notes";
--> statement-breakpoint
ALTER TABLE "accepted_items" DROP COLUMN IF EXISTS "image_url";
--> statement-breakpoint
ALTER TABLE "accepted_items" DROP COLUMN IF EXISTS "box_required";
--> statement-breakpoint
TRUNCATE TABLE "accepted_items" RESTART IDENTITY;
--> statement-breakpoint
INSERT INTO "accepted_items" ("name", "category", "is_active") VALUES
  ('Scientific Calculators', 'Study & Calculators', true),
  ('Drawing Tablets', 'Study & Calculators', true),
  ('Engineering Instrument Sets', 'Study & Calculators', true),
  ('Arduino / Raspberry Pi Kits', 'Study & Calculators', true),
  ('Wireless Earbuds', 'Audio', true),
  ('Headphones', 'Audio', true),
  ('Portable Bluetooth Speakers', 'Audio', true),
  ('Power Banks', 'Tech & Power', true),
  ('Surge-Protected Multiplugs', 'Tech & Power', true),
  ('Keyboards & Mice', 'Tech & Power', true),
  ('External HDD / SSD', 'Tech & Power', true),
  ('Smartwatches & Fitness Bands', 'Tech & Power', true),
  ('Game Controllers', 'Tech & Power', true),
  ('Acoustic Guitars', 'Hostel & Lifestyle', true),
  ('Branded Watches', 'Hostel & Lifestyle', true);

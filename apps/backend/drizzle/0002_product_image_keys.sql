ALTER TABLE "product_images" RENAME COLUMN "image_url" TO "object_key";
--> statement-breakpoint
-- Only the four known development fixtures have a deterministic key.
UPDATE "product_images" SET "object_key" = CASE "object_key"
  WHEN 'https://placehold.co/800x800?text=Chocolate+Cake' THEN 'products/chocolate-cake.webp'
  WHEN 'https://placehold.co/800x800?text=Cake+Slice' THEN 'products/cake-slice.webp'
  WHEN 'https://placehold.co/800x800?text=Cupcakes' THEN 'products/cupcakes.webp'
  WHEN 'https://placehold.co/800x800?text=Tasting+Box' THEN 'products/tasting-box.webp'
  ELSE "object_key"
END;
--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM product_images WHERE object_key !~ '^products/([A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+([.][A-Za-z0-9_-]+)*$' OR length(object_key) > 1024) THEN
    RAISE EXCEPTION 'Unmapped product image URL. Map existing images to object keys before migrating.';
  END IF;
END $$;

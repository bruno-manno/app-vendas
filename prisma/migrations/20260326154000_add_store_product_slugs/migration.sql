-- Add new slug columns (nullable during backfill)
ALTER TABLE "Store" ADD COLUMN "slug" TEXT;
ALTER TABLE "Product" ADD COLUMN "slug" TEXT;

-- Ensure all products have a store before setting NOT NULL.
WITH existing_default_store AS (
    SELECT "id"
    FROM "Store"
    WHERE LOWER("name") = LOWER('Loja padrão')
    ORDER BY "createdAt" ASC
    LIMIT 1
),
inserted_default_store AS (
    INSERT INTO "Store" ("id", "name", "createdAt")
    SELECT CONCAT('store_', SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 20)), 'Loja padrão', CURRENT_TIMESTAMP
    WHERE NOT EXISTS (SELECT 1 FROM existing_default_store)
    RETURNING "id"
),
target_default_store AS (
    SELECT "id" FROM existing_default_store
    UNION ALL
    SELECT "id" FROM inserted_default_store
)
UPDATE "Product"
SET "storeId" = (SELECT "id" FROM target_default_store LIMIT 1)
WHERE "storeId" IS NULL;

-- Backfill unique slugs for stores.
WITH store_base AS (
    SELECT
        "id",
        COALESCE(
            NULLIF(
                BTRIM(
                    REGEXP_REPLACE(LOWER("name"), '[^a-z0-9]+', '-', 'g'),
                    '-'
                ),
                ''
            ),
            'loja'
        ) AS base_slug
    FROM "Store"
),
store_ranked AS (
    SELECT
        "id",
        base_slug,
        ROW_NUMBER() OVER (PARTITION BY base_slug ORDER BY "id") AS slug_rank
    FROM store_base
)
UPDATE "Store" s
SET "slug" = CASE
    WHEN sr.slug_rank = 1 THEN sr.base_slug
    ELSE sr.base_slug || '-' || sr.slug_rank::TEXT
END
FROM store_ranked sr
WHERE s."id" = sr."id";

-- Backfill unique slugs for products inside each store.
WITH product_base AS (
    SELECT
        "id",
        "storeId",
        COALESCE(
            NULLIF(
                BTRIM(
                    REGEXP_REPLACE(LOWER("name"), '[^a-z0-9]+', '-', 'g'),
                    '-'
                ),
                ''
            ),
            'produto'
        ) AS base_slug
    FROM "Product"
),
product_ranked AS (
    SELECT
        "id",
        "storeId",
        base_slug,
        ROW_NUMBER() OVER (PARTITION BY "storeId", base_slug ORDER BY "id") AS slug_rank
    FROM product_base
)
UPDATE "Product" p
SET "slug" = CASE
    WHEN pr.slug_rank = 1 THEN pr.base_slug
    ELSE pr.base_slug || '-' || pr.slug_rank::TEXT
END
FROM product_ranked pr
WHERE p."id" = pr."id";

-- Enforce required columns and final constraints.
ALTER TABLE "Product" ALTER COLUMN "storeId" SET NOT NULL;
ALTER TABLE "Store" ALTER COLUMN "slug" SET NOT NULL;
ALTER TABLE "Product" ALTER COLUMN "slug" SET NOT NULL;

ALTER TABLE "Product" DROP CONSTRAINT IF EXISTS "Product_storeId_fkey";
ALTER TABLE "Product"
ADD CONSTRAINT "Product_storeId_fkey"
FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

DROP INDEX IF EXISTS "Store_name_key";
CREATE UNIQUE INDEX "Store_slug_key" ON "Store"("slug");
CREATE UNIQUE INDEX "Product_storeId_slug_key" ON "Product"("storeId", "slug");

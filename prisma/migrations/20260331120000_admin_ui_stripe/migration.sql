-- Remove manual payments (Stripe-only flow)
DELETE FROM "Payment";
DROP TABLE IF EXISTS "Payment";

-- Admin default home screen preference
CREATE TYPE "AdminDefaultHome" AS ENUM ('DASHBOARD', 'ORDERS', 'PRODUCTS', 'RESELLERS');
ALTER TABLE "User" ADD COLUMN "adminDefaultHome" "AdminDefaultHome";
UPDATE "User" SET "adminDefaultHome" = 'DASHBOARD' WHERE "role" = 'ADMIN';

-- Order: Stripe + paid timestamp
ALTER TABLE "Order" ADD COLUMN "stripeCheckoutSessionId" TEXT;
ALTER TABLE "Order" ADD COLUMN "stripePaymentIntentId" TEXT;
ALTER TABLE "Order" ADD COLUMN "stripeFeeAmount" DECIMAL(10,2);
ALTER TABLE "Order" ADD COLUMN "paidAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "Order_stripeCheckoutSessionId_key" ON "Order"("stripeCheckoutSessionId");

-- Replace OrderStatus enum (PENDING, PAID, CANCELLED, ARCHIVED)
ALTER TABLE "Order" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Order" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
DROP TYPE "OrderStatus";
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'CANCELLED', 'ARCHIVED');
UPDATE "Order" SET "status" = CASE "status"
  WHEN 'PENDING' THEN 'PENDING'
  WHEN 'PREPARING' THEN 'PAID'
  WHEN 'SHIPPED' THEN 'PAID'
  WHEN 'CANCELLED' THEN 'CANCELLED'
  ELSE 'PENDING'
END;
ALTER TABLE "Order" ALTER COLUMN "status" TYPE "OrderStatus" USING ("status"::"OrderStatus");
ALTER TABLE "Order" ALTER COLUMN "status" SET DEFAULT 'PENDING'::"OrderStatus";

-- Product: base price + multiple images
ALTER TABLE "Product" ADD COLUMN "basePrice" DECIMAL(10,2);

CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ProductImage_productId_idx" ON "ProductImage"("productId");
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ProductImage" ("id", "productId", "url", "sortOrder", "createdAt")
SELECT gen_random_uuid()::text, "id", "imageUrl", 0, CURRENT_TIMESTAMP
FROM "Product"
WHERE "imageUrl" IS NOT NULL AND trim("imageUrl") <> '';

ALTER TABLE "Product" DROP COLUMN "imageUrl";

-- User reseller/share/profile fields
ALTER TABLE "User"
ADD COLUMN "resellerSlug" TEXT,
ADD COLUMN "profileImageUrl" TEXT,
ADD COLUMN "shareMessage" TEXT,
ADD COLUMN "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false;

-- Unique slug per store (nullable-friendly in Postgres)
CREATE UNIQUE INDEX "User_storeId_resellerSlug_key" ON "User"("storeId", "resellerSlug");

-- Order cancellation and referral tracking
ALTER TABLE "Order"
ADD COLUMN "cancelReason" TEXT,
ADD COLUMN "orderSource" TEXT,
ADD COLUMN "referralSlug" TEXT;

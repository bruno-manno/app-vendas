-- Drop old idempotency uniqueness scoped only by store.
DROP INDEX IF EXISTS "Order_storeId_idempotencyKey_key";
DROP INDEX IF EXISTS "Payment_storeId_idempotencyKey_key";

-- Recreate uniqueness scoped by store + reseller + key.
CREATE UNIQUE INDEX "Order_storeId_resellerId_idempotencyKey_key"
ON "Order"("storeId", "resellerId", "idempotencyKey");

CREATE UNIQUE INDEX "Payment_storeId_resellerId_idempotencyKey_key"
ON "Payment"("storeId", "resellerId", "idempotencyKey");

/**
 * Barrel re-exports for Zod schemas (split by feature).
 * Prefer importing from this file or from `@/server/validation/<feature>` directly.
 */
export {
  idSchema,
  imageUrlSchema,
  isSupportedId,
  idempotencyKeySchema,
} from "@/server/validation/common";
export { loginSchema } from "@/server/validation/auth";
export {
  catalogQuerySchema,
  createProductSchema,
  productImageSchema,
  updateProductSchema,
  variantsUpsertSchema,
} from "@/server/validation/product";
export { checkoutSchema, orderStatusPatchSchema, variantStockPatchSchema } from "@/server/validation/order";
export { paymentCreateSchema } from "@/server/validation/payment";
export {
  DEFAULT_PAGE,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  idParamSchema,
  paginationQuerySchema,
} from "@/server/validation/pagination";

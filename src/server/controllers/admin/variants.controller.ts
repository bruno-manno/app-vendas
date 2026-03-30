import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { adjustVariantStock } from "@/server/services/variant.service";
import { parseJsonBody } from "@/server/validation/request";
import { idParamSchema, variantStockPatchSchema } from "@/server/validation/schemas";

export async function patchVariantStock(request: Request, variantId: string, user: SessionUser) {
  const body = variantStockPatchSchema.parse(await parseJsonBody(request));
  const storeId = getActorStoreId(user);
  return adjustVariantStock(storeId, variantId, body.action, body.quantity);
}

export function parseVariantIdParams(raw: Record<string, string>) {
  return idParamSchema.parse(raw);
}

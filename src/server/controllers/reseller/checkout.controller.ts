import type { SessionUser } from "@/lib/auth";
import { assertSelfAccess, getActorStoreId } from "@/server/auth/permissions";
import { createStripeCheckoutSessionForReseller } from "@/server/services/stripeCheckout.service";
import { parseJsonBody } from "@/server/validation/request";
import { checkoutSchema, idempotencyKeySchema } from "@/server/validation/schemas";

export async function postResellerCheckoutSession(request: Request, user: SessionUser) {
  const body = checkoutSchema.parse(await parseJsonBody(request));
  const headerKey = request.headers.get("idempotency-key");
  const resolvedIdempotencyKey = body.idempotencyKey ?? headerKey ?? "";
  const idempotencyKey = idempotencyKeySchema.parse(resolvedIdempotencyKey);
  assertSelfAccess(user, user.id);
  const storeId = getActorStoreId(user);
  return createStripeCheckoutSessionForReseller(storeId, user.id, body.items, idempotencyKey, {
    referralSlug: body.referralSlug,
    orderSource: body.orderSource,
  });
}

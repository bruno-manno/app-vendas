import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { registerPayment } from "@/server/services/payment.service";
import { parseJsonBody } from "@/server/validation/request";
import { paymentCreateSchema } from "@/server/validation/schemas";

export async function adminRegisterPayment(request: Request, user: SessionUser) {
  const body = paymentCreateSchema.parse(await parseJsonBody(request));
  const storeId = getActorStoreId(user);
  return registerPayment({
    storeId,
    resellerId: body.resellerId,
    amount: body.amount,
    note: body.note,
    idempotencyKey: body.idempotencyKey,
  });
}

import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { registerPayment } from "@/server/services/payment.service";
import { parseJsonBody } from "@/server/validation/request";
import { paymentCreateSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const POST = withAdminRoute(async (request, _context, user) => {
  try {
    const body = paymentCreateSchema.parse(await parseJsonBody(request));
    const storeId = getStoreId(user);

    const payment = await registerPayment({
      storeId,
      resellerId: body.resellerId,
      amount: body.amount,
      note: body.note,
    });

    return ok(payment, 201);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return fail(zodFirstErrorMessage(error), 400);
    }
    return fail("Não foi possível registrar o pagamento.", 400);
  }
});

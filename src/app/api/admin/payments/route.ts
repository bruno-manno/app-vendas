import { mapRouteError, ok } from "@/lib/api";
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
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível registrar o pagamento.",
    });
  }
});

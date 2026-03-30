import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { adminRegisterPayment } from "@/server/controllers/admin/payments.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const POST = withAdminRoute(async (request, _context, user) => {
  try {
    const payment = await adminRegisterPayment(request, user);
    return ok(payment, 201);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível registrar o pagamento.",
    });
  }
});

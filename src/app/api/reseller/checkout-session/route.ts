import { mapRouteError, ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { postResellerCheckoutSession } from "@/server/controllers/reseller/checkout.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const POST = withResellerRoute(async (request, _context, user) => {
  try {
    const data = await postResellerCheckoutSession(request, user);
    return ok(data, 201);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível iniciar o pagamento.",
    });
  }
});

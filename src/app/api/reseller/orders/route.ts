import { mapRouteError, ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import {
  listResellerOrders,
  postResellerCheckout,
} from "@/server/controllers/reseller/orders.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const POST = withResellerRoute(async (request, _context, user) => {
  try {
    const order = await postResellerCheckout(request, user);
    return ok(order, 201);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível finalizar o pedido.",
    });
  }
});

export const GET = withResellerRoute(async (request, _context, user) => {
  const orders = await listResellerOrders(request, user);
  return ok(orders);
});

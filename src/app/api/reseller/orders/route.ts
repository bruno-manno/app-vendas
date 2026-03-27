import { mapRouteError, ok } from "@/lib/api";
import { withResellerRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";
import { createOrderForReseller, getResellerOrders } from "@/server/services/order.service";
import { parseJsonBody } from "@/server/validation/request";
import { checkoutSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const POST = withResellerRoute(async (request, _context, user) => {
  try {
    const body = checkoutSchema.parse(await parseJsonBody(request));
    const storeId = getStoreId(user);
    const order = await createOrderForReseller(storeId, user.id, body.items);
    return ok(order, 201);
  } catch (error) {
    return mapRouteError(error, {
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível finalizar o pedido.",
    });
  }
});

export const GET = withResellerRoute(async (_request, _context, user) => {
  const storeId = getStoreId(user);
  const orders = await getResellerOrders(storeId, user.id);
  return ok(orders);
});

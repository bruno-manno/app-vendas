import { z } from "zod";
import { mapRouteError, ok } from "@/lib/api";
import { parseJsonBody } from "@/server/validation/request";
import { createStripeCheckoutSessionForReseller } from "@/server/services/stripeCheckout.service";
import { findResellerPublicBySlug } from "@/server/repositories/user.repository";

const bodySchema = z.object({
  resellerSlug: z.string().trim().min(2).max(80),
  items: z
    .array(
      z.object({
        variantId: z.string().trim().min(3),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1, { message: "O carrinho está vazio." }),
});

export async function POST(request: Request) {
  try {
    const body = bodySchema.parse(await parseJsonBody(request));
    const reseller = await findResellerPublicBySlug(body.resellerSlug);
    if (!reseller?.storeId) {
      return Response.json({ message: "Revendedora não encontrada." }, { status: 404 });
    }
    const idempotencyKey = crypto.randomUUID();
    const session = await createStripeCheckoutSessionForReseller(
      reseller.storeId,
      reseller.id,
      body.items,
      idempotencyKey,
      {
        referralSlug: body.resellerSlug,
        orderSource: "shared_catalog",
        successPath: `/catalog/r/${body.resellerSlug}?checkout=success`,
        cancelPath: `/catalog/r/${body.resellerSlug}?checkout=cancelled`,
      },
    );
    return ok(session, 201);
  } catch (error) {
    return mapRouteError(error, {
      request,
      fallbackMessage: "Erro ao finalizar pedido",
    });
  }
}

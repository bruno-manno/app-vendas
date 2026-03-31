import { NextResponse } from "next/server";
import { mapRouteError } from "@/lib/api";
import { handleStripeWebhook } from "@/server/services/stripeCheckout.service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("stripe-signature");
    await handleStripeWebhook(rawBody, signature);
    return NextResponse.json({ received: true });
  } catch (error) {
    return mapRouteError(error, {
      request,
      fallbackMessage: "Webhook inválido.",
    });
  }
}

import type Stripe from "stripe";
import { AppError } from "@/core/errors";
import { aggregateCheckoutLines } from "@/domain/order";
import { getPublicAppUrl, getStripeWebhookSecret } from "@/lib/env";
import { getStripe } from "@/lib/stripe";
import { logError, logEvent } from "@/lib/logger";
import { db } from "@/server/db/client";
import { createPaidOrderAfterStripeCheckout } from "@/server/services/order.service";
import { findOrderByStripeSessionId } from "@/server/repositories/order.repository";

type CheckoutItem = { variantId: string; quantity: number };

export async function createStripeCheckoutSessionForReseller(
  storeId: string,
  resellerId: string,
  items: CheckoutItem[],
  idempotencyKey: string,
  options?: { referralSlug?: string; orderSource?: string; successPath?: string; cancelPath?: string },
) {
  if (!items.length) {
    throw new AppError("BAD_REQUEST", "O carrinho está vazio.");
  }

  let stripe: ReturnType<typeof getStripe>;
  try {
    stripe = getStripe();
  } catch {
    throw new AppError(
      "INTERNAL_ERROR",
      "Pagamentos online não configurados. Defina STRIPE_SECRET_KEY no ambiente.",
      { status: 503, expose: true },
    );
  }
  const aggregated = aggregateCheckoutLines(items);

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];

  for (const item of aggregated) {
    const variant = await db.productVariant.findFirst({
      where: { id: item.variantId, storeId },
      include: { product: { select: { name: true } } },
    });
    if (!variant) {
      throw new AppError("NOT_FOUND", "Variante não encontrada.");
    }
    if (variant.stockQuantity < item.quantity) {
      throw new AppError("CONFLICT", "Estoque insuficiente para este produto.");
    }

    const unit = Number(variant.resellerPrice);
    const name = `${variant.product.name} — ${variant.color} / ${variant.size}`;

    lineItems.push({
      price_data: {
        currency: "brl",
        product_data: { name },
        unit_amount: Math.round(unit * 100),
      },
      quantity: item.quantity,
    });
  }

  const base = getPublicAppUrl();
  const itemsPayload = aggregated.map((row) => ({
    variantId: row.variantId,
    quantity: row.quantity,
  }));

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: lineItems,
    success_url: `${base}${options?.successPath ?? "/reseller/orders?checkout=success"}`,
    cancel_url: `${base}${options?.cancelPath ?? "/reseller/cart?checkout=cancelled"}`,
    client_reference_id: resellerId,
    metadata: {
      storeId,
      resellerId,
      idempotencyKey,
      itemsJson: JSON.stringify(itemsPayload),
      referralSlug: options?.referralSlug ?? "",
      orderSource: options?.orderSource ?? "reseller",
    },
  });

  if (!session.url) {
    throw new AppError("INTERNAL_ERROR", "Não foi possível iniciar o pagamento.");
  }

  const checkoutUrl = session.url;
  return { url: checkoutUrl, checkoutUrl, sessionId: session.id };
}

export async function handleStripeWebhook(rawBody: string, signature: string | null) {
  const stripe = getStripe();
  const webhookSecret = getStripeWebhookSecret();

  if (!signature) {
    throw new AppError("BAD_REQUEST", "Assinatura ausente.");
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    logError("stripe.webhook.signature", err, {});
    throw new AppError("BAD_REQUEST", "Assinatura inválida.");
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    await fulfillCheckoutSession(session.id);
  }

  return { received: true };
}

async function fulfillCheckoutSession(sessionId: string) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["payment_intent", "payment_intent.latest_charge.balance_transaction"],
  });

  const storeId = session.metadata?.storeId;
  const resellerId = session.metadata?.resellerId;
  const itemsJson = session.metadata?.itemsJson;
  const idempotencyKey = session.metadata?.idempotencyKey ?? "";
  const referralSlug = session.metadata?.referralSlug ?? undefined;
  const orderSource = session.metadata?.orderSource ?? undefined;

  if (!storeId || !resellerId || !itemsJson) {
    logError("stripe.webhook.metadata", new Error("missing metadata"), { sessionId });
    throw new AppError("BAD_REQUEST", "Metadados incompletos.");
  }

  const existing = await findOrderByStripeSessionId(session.id);
  if (existing) {
    return existing;
  }

  let items: CheckoutItem[];
  try {
    items = JSON.parse(itemsJson) as CheckoutItem[];
  } catch {
    throw new AppError("BAD_REQUEST", "Carrinho inválido.");
  }

  const paymentIntent = session.payment_intent;
  let paymentIntentId: string | null = null;
  if (typeof paymentIntent === "string") {
    paymentIntentId = paymentIntent;
  } else if (paymentIntent && typeof paymentIntent === "object" && "id" in paymentIntent) {
    paymentIntentId = (paymentIntent as Stripe.PaymentIntent).id;
  }

  let feeAmount: number | null = null;
  try {
    const pi =
      typeof paymentIntent === "object" && paymentIntent && "latest_charge" in paymentIntent
        ? (paymentIntent as Stripe.PaymentIntent)
        : null;
    const chargeRef = pi?.latest_charge;
    if (chargeRef) {
      const chargeId = typeof chargeRef === "string" ? chargeRef : chargeRef.id;
      const charge = await stripe.charges.retrieve(chargeId, {
        expand: ["balance_transaction"],
      });
      const bt = charge.balance_transaction;
      if (bt && typeof bt === "object" && "fee" in bt) {
        feeAmount = (bt as Stripe.BalanceTransaction).fee / 100;
      }
    }
  } catch {
    feeAmount = null;
  }

  const paidAt = new Date();

  try {
    const order = await createPaidOrderAfterStripeCheckout(
      storeId,
      resellerId,
      items,
      {
        sessionId: session.id,
        paymentIntentId,
        feeAmount,
        paidAt,
        referralSlug,
        orderSource,
      },
      { idempotencyKey: idempotencyKey || session.id },
    );

    logEvent("stripe.checkout.fulfilled", {
      orderId: order.id,
      sessionId: session.id,
      resellerId,
    });

    return order;
  } catch (err) {
    const code = err instanceof AppError ? err.code : "UNKNOWN";
    logError("stripe.checkout.fulfill_failed", err, {
      sessionId: session.id,
      storeId,
      resellerId,
      code,
    });
    throw err;
  }
}

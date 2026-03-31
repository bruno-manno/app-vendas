import Stripe from "stripe";
import { getStripeSecretKey } from "@/lib/env";

let stripeSingleton: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeSingleton) {
    stripeSingleton = new Stripe(getStripeSecretKey(), {
      typescript: true,
    });
  }
  return stripeSingleton;
}

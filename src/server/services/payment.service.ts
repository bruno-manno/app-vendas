import { logEvent } from "@/lib/logger";
import { createPaymentRecord, findResellerInStoreForPayment } from "@/server/repositories/payment.repository";

export type RegisterPaymentInput = {
  storeId: string;
  resellerId: string;
  amount: number;
  note?: string;
};

export async function registerPayment(input: RegisterPaymentInput) {
  const reseller = await findResellerInStoreForPayment(input.storeId, input.resellerId);
  if (!reseller) {
    throw new Error("Revendedora não encontrada para esta loja.");
  }

  const payment = await createPaymentRecord({
    storeId: input.storeId,
    resellerId: input.resellerId,
    amount: input.amount,
    note: input.note,
  });

  logEvent("payment.registered", {
    paymentId: payment.id,
    resellerId: input.resellerId,
    amount: input.amount,
  });

  return payment;
}

import { Prisma, UserRole } from "@prisma/client";
import { logEvent } from "@/lib/logger";
import { db } from "@/server/db/client";

export type RegisterPaymentInput = {
  storeId: string;
  resellerId: string;
  amount: number;
  note?: string;
};

export async function registerPayment(input: RegisterPaymentInput) {
  const reseller = await db.user.findFirst({
    where: {
      id: input.resellerId,
      storeId: input.storeId,
      role: UserRole.RESELLER,
    },
    select: { id: true },
  });
  if (!reseller) {
    throw new Error("Revendedora não encontrada para esta loja.");
  }

  const payment = await db.payment.create({
    data: {
      storeId: input.storeId,
      resellerId: input.resellerId,
      amount: new Prisma.Decimal(input.amount),
      note: input.note ?? undefined,
    },
  });

  logEvent("payment.registered", {
    paymentId: payment.id,
    resellerId: input.resellerId,
    amount: input.amount,
  });

  return payment;
}

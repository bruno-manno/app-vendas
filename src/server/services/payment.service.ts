import { Prisma } from "@prisma/client";
import { AppError } from "@/core/errors";
import { logEvent } from "@/lib/logger";
import {
  createPaymentRecord,
  findPaymentByIdempotencyKey,
  findResellerInStoreForPayment,
} from "@/server/repositories/payment.repository";

export type RegisterPaymentInput = {
  storeId: string;
  resellerId: string;
  amount: number;
  note?: string;
  idempotencyKey?: string;
};

export async function registerPayment(input: RegisterPaymentInput) {
  const reseller = await findResellerInStoreForPayment(input.storeId, input.resellerId);
  if (!reseller) {
    throw new AppError("NOT_FOUND", "Revendedora não encontrada para esta loja.");
  }

  const { idempotencyKey } = input;
  if (idempotencyKey) {
    const existing = await findPaymentByIdempotencyKey(
      input.storeId,
      input.resellerId,
      idempotencyKey,
    );
    if (existing) {
      if (Number(existing.amount) !== input.amount) {
        throw new AppError(
          "CONFLICT",
          "Já existe um pagamento com esta chave e outro valor.",
          { expose: true },
        );
      }
      return existing;
    }
  }

  try {
    const payment = await createPaymentRecord({
      storeId: input.storeId,
      resellerId: input.resellerId,
      amount: input.amount,
      note: input.note,
      idempotencyKey,
    });

    logEvent("payment.registered", {
      paymentId: payment.id,
      resellerId: input.resellerId,
      amount: input.amount,
    });

    return payment;
  } catch (error) {
    if (
      idempotencyKey &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const replay = await findPaymentByIdempotencyKey(
        input.storeId,
        input.resellerId,
        idempotencyKey,
      );
      if (replay) {
        if (Number(replay.amount) !== input.amount) {
          throw new AppError(
            "CONFLICT",
            "Já existe um pagamento com esta chave e outro valor.",
            { expose: true },
          );
        }
        return replay;
      }
    }
    throw error;
  }
}

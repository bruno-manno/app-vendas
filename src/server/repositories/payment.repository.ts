import { Prisma, UserRole } from "@prisma/client";
import { db } from "@/server/db/client";

export async function findResellerInStoreForPayment(storeId: string, resellerId: string) {
  return db.user.findFirst({
    where: {
      id: resellerId,
      storeId,
      role: UserRole.RESELLER,
    },
    select: { id: true },
  });
}

export async function findPaymentByIdempotencyKey(
  storeId: string,
  resellerId: string,
  idempotencyKey: string,
) {
  return db.payment.findFirst({
    where: { storeId, resellerId, idempotencyKey },
  });
}

export async function createPaymentRecord(input: {
  storeId: string;
  resellerId: string;
  amount: number;
  note?: string;
  idempotencyKey?: string;
}) {
  return db.payment.create({
    data: {
      storeId: input.storeId,
      resellerId: input.resellerId,
      amount: new Prisma.Decimal(input.amount),
      note: input.note ?? undefined,
      idempotencyKey: input.idempotencyKey,
    },
  });
}

export async function findResellerPayments(
  storeId: string,
  resellerId: string,
  params: { skip: number; take: number },
) {
  return db.payment.findMany({
    where: { storeId, resellerId },
    orderBy: { paidAt: "desc" },
    skip: params.skip,
    take: params.take,
    select: {
      id: true,
      amount: true,
      paidAt: true,
      note: true,
    },
  });
}

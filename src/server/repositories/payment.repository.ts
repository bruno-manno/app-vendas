import { db } from "@/server/db/client";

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

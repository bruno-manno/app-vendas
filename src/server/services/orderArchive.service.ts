import { db } from "@/server/db/client";
import { archivePaidOrdersBefore } from "@/server/repositories/order.repository";

/** Archives PAID orders with createdAt before the first instant of the current calendar month (all stores). */
export async function runMonthlyOrderArchiveJob() {
  const now = new Date();
  const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

  const stores = await db.store.findMany({ select: { id: true } });
  let totalArchived = 0;
  for (const s of stores) {
    const result = await archivePaidOrdersBefore(s.id, startOfCurrentMonth);
    totalArchived += result.count;
  }

  return { archived: totalArchived };
}

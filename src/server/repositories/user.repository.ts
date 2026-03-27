import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";

export async function findResellers(storeId: string, params: { skip: number; take: number }) {
  return db.user.findMany({
    where: { storeId, role: UserRole.RESELLER },
    select: { id: true, name: true, email: true },
    orderBy: { createdAt: "asc" },
    skip: params.skip,
    take: params.take,
  });
}

export async function findResellersByName(storeId: string) {
  return db.user.findMany({
    where: { storeId, role: UserRole.RESELLER },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });
}

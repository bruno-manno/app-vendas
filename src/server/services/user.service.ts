import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";

export async function listResellers(storeId: string) {
  return db.user.findMany({
    where: { storeId, role: UserRole.RESELLER },
    select: { id: true, name: true, email: true },
    orderBy: { createdAt: "asc" },
  });
}

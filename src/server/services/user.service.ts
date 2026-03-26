import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";

export async function listResellers() {
  return db.user.findMany({
    where: { role: UserRole.RESELLER },
    select: { id: true, name: true, email: true },
    orderBy: { createdAt: "asc" },
  });
}

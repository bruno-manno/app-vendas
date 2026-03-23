import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

export async function GET() {
  try {
    await requireRole(UserRole.ADMIN);
    const resellers = await db.user.findMany({
      where: { role: UserRole.RESELLER },
      select: { id: true, name: true, email: true },
      orderBy: { createdAt: "asc" },
    });
    return ok(resellers);
  } catch (error) {
    return mapAuthError(error);
  }
}

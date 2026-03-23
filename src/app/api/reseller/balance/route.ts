import { UserRole } from "@prisma/client";
import { mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { getResellerBalance } from "@/server/services/balance.service";

export async function GET() {
  try {
    const user = await requireRole(UserRole.RESELLER);
    const balance = await getResellerBalance(user.id);
    return ok(balance);
  } catch (error) {
    return mapAuthError(error);
  }
}

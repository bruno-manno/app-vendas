import { UserRole } from "@prisma/client";
import { mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { getResellerPaymentHistory } from "@/server/services/balance.service";

export async function GET() {
  try {
    const user = await requireRole(UserRole.RESELLER);
    const payments = await getResellerPaymentHistory(user.id);
    return ok(payments);
  } catch (error) {
    return mapAuthError(error);
  }
}

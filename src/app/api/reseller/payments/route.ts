import { mapAuthError, ok } from "@/lib/api";
import { requireReseller } from "@/lib/auth";
import { getResellerPaymentHistory } from "@/server/services/balance.service";

export async function GET() {
  try {
    const user = await requireReseller();
    const payments = await getResellerPaymentHistory(user.id);
    return ok(payments);
  } catch (error) {
    return mapAuthError(error);
  }
}

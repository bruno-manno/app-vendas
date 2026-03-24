import { mapAuthError, ok } from "@/lib/api";
import { requireReseller } from "@/lib/auth";
import { getResellerBalance } from "@/server/services/balance.service";

export async function GET() {
  try {
    const user = await requireReseller();
    const balance = await getResellerBalance(user.id);
    return ok(balance);
  } catch (error) {
    return mapAuthError(error);
  }
}

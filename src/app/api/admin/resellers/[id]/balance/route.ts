import { mapAuthError, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { getResellerBalance } from "@/server/services/balance.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const balance = await getResellerBalance(id);
    return ok(balance);
  } catch (error) {
    return mapAuthError(error);
  }
}

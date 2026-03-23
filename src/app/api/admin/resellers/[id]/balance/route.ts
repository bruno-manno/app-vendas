import { UserRole } from "@prisma/client";
import { mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { getResellerBalance } from "@/server/services/balance.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(UserRole.ADMIN);
    const { id } = await context.params;
    const balance = await getResellerBalance(id);
    return ok(balance);
  } catch (error) {
    return mapAuthError(error);
  }
}

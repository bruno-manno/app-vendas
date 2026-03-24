import { mapAuthError, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { getAdminDashboardSnapshot } from "@/server/services/adminDashboard.service";

export async function GET() {
  try {
    await requireAdmin();
    const data = await getAdminDashboardSnapshot();
    return ok(data);
  } catch (error) {
    return mapAuthError(error);
  }
}

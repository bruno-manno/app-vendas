import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { patchAdminSettings } from "@/server/controllers/admin/settings.controller";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export const PATCH = withAdminRoute(async (request, _context, user) => {
  try {
    const data = await patchAdminSettings(request, user);
    return ok(data);
  } catch (error) {
    return mapRouteError(error, {
      request,
      zodMessage: zodFirstErrorMessage,
      fallbackMessage: "Não foi possível salvar as configurações.",
    });
  }
});

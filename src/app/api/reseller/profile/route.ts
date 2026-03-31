import { mapRouteError, ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { resellerProfileUpdateSchema } from "@/server/validation/schemas";
import { parseJsonBody } from "@/server/validation/request";
import { saveResellerProfile } from "@/server/services/user.service";
import { getActorStoreId } from "@/server/auth/permissions";

export const PATCH = withResellerRoute(async (request, _context, user) => {
  try {
    const body = resellerProfileUpdateSchema.parse(await parseJsonBody(request));
    const profile = await saveResellerProfile(
      { id: user.id, storeId: getActorStoreId(user), name: user.name },
      body,
    );
    return ok(profile);
  } catch (error) {
    return mapRouteError(error, {
      fallbackMessage: "Não foi possível atualizar o perfil.",
    });
  }
});

import type { SessionUser } from "@/lib/auth";
import { getActorStoreId } from "@/server/auth/permissions";
import { parsePagination } from "@/server/http/pagination";
import { listResellersDetailed } from "@/server/services/user.service";
import { idParamSchema } from "@/server/validation/schemas";

export async function listAdminResellers(request: Request, user: SessionUser) {
  const storeId = getActorStoreId(user);
  const pagination = parsePagination(request.url);
  return listResellersDetailed(storeId, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}

export function parseResellerIdParams(raw: Record<string, string>) {
  return idParamSchema.parse(raw);
}

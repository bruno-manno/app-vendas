import type { SessionUser } from "@/lib/auth";
import { getStoreId } from "@/lib/auth";
import { parsePagination } from "@/server/http/pagination";
import { getResellerBalance } from "@/server/services/balance.service";
import { listResellers } from "@/server/services/user.service";
import { idParamSchema } from "@/server/validation/schemas";

export async function listAdminResellers(request: Request, user: SessionUser) {
  const storeId = getStoreId(user);
  const pagination = parsePagination(request.url);
  return listResellers(storeId, {
    skip: pagination.skip,
    take: pagination.limit,
  });
}

export async function getAdminResellerBalance(resellerId: string, user: SessionUser) {
  const storeId = getStoreId(user);
  return getResellerBalance(storeId, resellerId);
}

export function parseResellerIdParams(raw: Record<string, string>) {
  return idParamSchema.parse(raw);
}

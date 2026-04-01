import { ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { getResellerCatalogFilterOptions } from "@/server/controllers/catalog.controller";

export const GET = withResellerRoute(async (_request, _context, user) => {
  const data = await getResellerCatalogFilterOptions(user);
  return ok(data);
});

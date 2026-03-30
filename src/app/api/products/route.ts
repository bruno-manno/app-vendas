import { ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { listAuthenticatedCatalog } from "@/server/controllers/catalog.controller";

export const GET = withResellerRoute(async (request, _context, user) => {
  const products = await listAuthenticatedCatalog(request, user);
  return ok(products);
});

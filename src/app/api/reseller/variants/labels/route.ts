import { ok } from "@/lib/api";
import { withResellerRoute } from "@/server/http/withRole";
import { getActorStoreId } from "@/server/auth/permissions";
import { db } from "@/server/db/client";

const MAX_IDS = 100;

export const GET = withResellerRoute(async (request, _context, user) => {
  const storeId = getActorStoreId(user);
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("ids") ?? "";
  const ids = [...new Set(raw.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, MAX_IDS);
  if (!ids.length) {
    return ok({});
  }

  const variants = await db.productVariant.findMany({
    where: { storeId, id: { in: ids } },
    select: {
      id: true,
      size: true,
      color: true,
      stockQuantity: true,
      resellerPrice: true,
      product: { select: { name: true } },
    },
  });

  const labels: Record<
    string,
    {
      size: string;
      color: string;
      productName: string;
      unitPrice: number;
      stockQuantity: number;
    }
  > = {};
  for (const v of variants) {
    labels[v.id] = {
      size: v.size,
      color: v.color,
      productName: v.product.name,
      unitPrice: Number(v.resellerPrice),
      stockQuantity: v.stockQuantity,
    };
  }
  return ok(labels);
});

import { db } from "@/server/db/client";
import { ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  await requireAuth();

  const products = await db.product.findMany({
    where: { isActive: true },
    include: {
      variants: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return ok(products);
}

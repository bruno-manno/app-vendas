import { db } from "@/server/db/client";
import { mapAuthError, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
    const orders = await db.order.findMany({
      include: {
        reseller: {
          select: { id: true, name: true, email: true },
        },
        items: {
          include: {
            variant: {
              include: {
                product: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(orders);
  } catch (error) {
    return mapAuthError(error);
  }
}

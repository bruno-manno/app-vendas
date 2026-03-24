import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createOrderForReseller } from "@/server/services/order.service";
import { checkoutSchema } from "@/server/validation/schemas";

export async function POST(request: Request) {
  try {
    const user = await requireRole(UserRole.RESELLER);
    const body = checkoutSchema.parse(await request.json());
    const order = await createOrderForReseller(user.id, body.items);
    return ok(order, 201);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Payload inválido", 400);
    if (error instanceof Error && !["UNAUTHORIZED", "FORBIDDEN"].includes(error.message)) {
      return fail(error.message, 400);
    }
    return mapAuthError(error);
  }
}

export async function GET() {
  try {
    const user = await requireRole(UserRole.RESELLER);
    const orders = await db.order.findMany({
      where: { resellerId: user.id },
      include: {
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

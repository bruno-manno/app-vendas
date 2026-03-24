import { z } from "zod";
import { UserRole } from "@prisma/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { setOrderStatus } from "@/server/services/order.service";
import { orderStatusPatchSchema } from "@/server/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(UserRole.ADMIN);
    const { status } = orderStatusPatchSchema.parse(await request.json());
    const { id } = await context.params;

    const order = await setOrderStatus(id, status);

    return ok(order);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Payload inválido", 400);
    if (error instanceof Error && !["UNAUTHORIZED", "FORBIDDEN"].includes(error.message)) {
      return fail(error.message, 400);
    }
    return mapAuthError(error);
  }
}

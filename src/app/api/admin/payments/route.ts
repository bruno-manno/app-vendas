import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { paymentCreateSchema } from "@/server/validation/schemas";

export async function POST(request: Request) {
  try {
    await requireRole(UserRole.ADMIN);
    const body = paymentCreateSchema.parse(await request.json());

    const payment = await db.payment.create({
      data: body,
    });

    return ok(payment, 201);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Payload inválido", 400);
    return mapAuthError(error);
  }
}

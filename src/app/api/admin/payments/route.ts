import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const schema = z.object({
  resellerId: z.string().min(1),
  amount: z.number().positive(),
  note: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    await requireRole(UserRole.ADMIN);
    const body = schema.parse(await request.json());

    const payment = await db.payment.create({
      data: body,
    });

    return ok(payment, 201);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Invalid payload", 400);
    return mapAuthError(error);
  }
}

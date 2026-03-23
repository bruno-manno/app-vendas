import { z } from "zod";
import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const createProductSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    await requireRole(UserRole.ADMIN);
    const body = createProductSchema.parse(await request.json());

    const product = await db.product.create({
      data: body,
    });

    return ok(product, 201);
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Invalid payload", 400);
    return mapAuthError(error);
  }
}

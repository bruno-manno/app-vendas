import { z } from "zod";
import { db } from "@/server/db/client";
import { fail, ok } from "@/lib/api";
import { setAuthCookie, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/server/validation/schemas";

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const user = await db.user.findUnique({
      where: { email: body.email },
    });

    if (!user) return fail("Credenciais inválidas", 401);
    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) return fail("Credenciais inválidas", 401);

    await setAuthCookie({
      userId: user.id,
      role: user.role,
      email: user.email,
    });

    return ok({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    if (error instanceof z.ZodError) return fail("Dados inválidos", 400);
    if (error instanceof Error && error.message.includes("JWT_SECRET")) {
      return fail(
        "Servidor sem JWT_SECRET. Copie .env.example para .env e defina JWT_SECRET.",
        500,
      );
    }
    console.error("[auth/login]", error);
    return fail("Erro interno do servidor", 500);
  }
}


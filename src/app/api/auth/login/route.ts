import { z } from "zod";
import { Prisma } from "@prisma/client";
import { PrismaClientInitializationError } from "@prisma/client/runtime/library";
import { db } from "@/server/db/client";
import { fail, ok } from "@/lib/api";
import { setAuthCookie, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

function mapPrismaLoginError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P1001" || error.code === "P1000" || error.code === "P1017") {
      return fail(
        "Não foi possível conectar ao banco de dados. Confira se o PostgreSQL está rodando e se DATABASE_URL no .env está correta.",
        503,
      );
    }
  }
  if (error instanceof PrismaClientInitializationError) {
    return fail(
      "Falha ao inicializar o banco de dados. Verifique DATABASE_URL e se o Prisma está migrado (npx prisma migrate dev).",
      503,
    );
  }
  if (error instanceof Error) {
    const msg = error.message;
    if (
      msg.includes("Can't reach database server") ||
      msg.includes("Connection refused") ||
      msg.includes("ECONNREFUSED")
    ) {
      return fail(
        "Banco de dados inacessível. Inicie o PostgreSQL (ex.: Docker) e confira DATABASE_URL.",
        503,
      );
    }
  }
  return null;
}

export async function POST(request: Request) {
  try {
    let json: unknown;
    try {
      json = await request.json();
    } catch {
      return fail("Corpo da requisição inválido (JSON esperado).", 400);
    }

    const body = loginSchema.parse(json);
    const user = await db.user.findUnique({
      where: { email: body.email },
    });

    if (!user) return fail("Credenciais inválidas", 401);
    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) return fail("Credenciais inválidas", 401);
    if (!user.storeId) return fail("Store inválida", 401);

    try {
      await setAuthCookie({
        userId: user.id,
        storeId: user.storeId,
        role: user.role,
        email: user.email,
      });
    } catch (cookieError) {
      console.error("[auth/login] setAuthCookie", cookieError);
      return fail(
        "Não foi possível criar a sessão. Verifique JWT_SECRET no .env e reinicie o servidor (npm run dev).",
        500,
      );
    }

    return ok({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    if (error instanceof Error && error.message.includes("JWT_SECRET")) {
      return fail(
        "Servidor sem JWT_SECRET. Copie .env.example para .env e defina JWT_SECRET.",
        500,
      );
    }

    const prismaMapped = mapPrismaLoginError(error);
    if (prismaMapped) return prismaMapped;

    console.error("[auth/login]", error);
    return fail("Erro interno do servidor", 500);
  }
}

import { z } from "zod";
import { Prisma } from "@prisma/client";
import { PrismaClientInitializationError } from "@prisma/client/runtime/library";
import { db } from "@/server/db/client";
import { fail, internalError, ok } from "@/lib/api";
import { setAuthCookie, verifyPassword } from "@/lib/auth";
import { logError, withRequestLogPayload } from "@/lib/logger";
import { AppError } from "@/core/errors";
import { parseJsonBody } from "@/server/validation/request";
import { checkRateLimit } from "@/server/http/rate-limit";
import { ensureResellerSlugForUser } from "@/server/services/user.service";
import { loginSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

function mapPrismaLoginError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P1001" || error.code === "P1000" || error.code === "P1017") {
      return fail("Serviço temporariamente indisponível.", 503, "INTERNAL_ERROR");
    }
  }
  if (error instanceof PrismaClientInitializationError) {
    return fail("Serviço temporariamente indisponível.", 503, "INTERNAL_ERROR");
  }
  if (error instanceof Error) {
    const msg = error.message;
    if (
      msg.includes("Can't reach database server") ||
      msg.includes("Connection refused") ||
      msg.includes("ECONNREFUSED")
    ) {
      return fail("Serviço temporariamente indisponível.", 503, "INTERNAL_ERROR");
    }
  }
  return null;
}

export async function handleLoginPost(request: Request) {
  try {
    const json = await parseJsonBody(request);
    const body = loginSchema.parse(json);
    const rate = checkRateLimit(request, {
      keyPrefix: "auth-login",
      keySuffix: body.email.toLowerCase(),
    });
    if (!rate.allowed) {
      return fail("Muitas tentativas de login. Tente novamente em instantes.", 429, "TOO_MANY_REQUESTS");
    }
    const user = await db.user.findUnique({
      where: { email: body.email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        storeId: true,
        passwordHash: true,
        adminDefaultHome: true,
        resellerSlug: true,
      },
    });

    if (!user) return fail("Credenciais inválidas", 401);
    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) return fail("Credenciais inválidas", 401);
    if (!user.storeId) throw new AppError("UNAUTHORIZED", "Não autorizado");
    await ensureResellerSlugForUser(user);

    try {
      await setAuthCookie({
        userId: user.id,
        storeId: user.storeId,
        role: user.role,
        email: user.email,
      });
    } catch (cookieError) {
      logError("auth.login.cookie_error", cookieError, withRequestLogPayload(request, { email: body.email }));
      return internalError("Não foi possível criar a sessão.");
    }

    return ok({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      ...(user.role === "ADMIN"
        ? {
            adminDefaultHome: user.adminDefaultHome ?? "DASHBOARD",
          }
        : {}),
    });
  } catch (error) {
    if (error instanceof z.ZodError) return fail(zodFirstErrorMessage(error), 400);
    const prismaMapped = mapPrismaLoginError(error);
    if (prismaMapped) return prismaMapped;

    logError("auth.login.failed", error, withRequestLogPayload(request, {}));
    return internalError();
  }
}

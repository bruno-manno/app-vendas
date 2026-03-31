import type { AdminDefaultHome } from "@prisma/client";
import { z } from "zod";
import type { SessionUser } from "@/lib/auth";
import { db } from "@/server/db/client";
import { AppError } from "@/core/errors";
import { parseJsonBody } from "@/server/validation/request";

const patchSchema = z.object({
  adminDefaultHome: z.enum(["DASHBOARD", "ORDERS", "PRODUCTS", "RESELLERS"]),
});

export async function patchAdminSettings(request: Request, user: SessionUser) {
  if (user.role !== "ADMIN") {
    throw new AppError("FORBIDDEN", "Apenas administradoras podem alterar estas configurações.");
  }
  const body = patchSchema.parse(await parseJsonBody(request));
  const home = body.adminDefaultHome as AdminDefaultHome;

  const updated = await db.user.update({
    where: { id: user.id },
    data: { adminDefaultHome: home },
    select: { id: true, adminDefaultHome: true },
  });

  return { adminDefaultHome: updated.adminDefaultHome };
}

import { Prisma } from "@prisma/client";
import { db } from "@/server/db/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { catalogQuerySchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export async function GET(request: Request) {
  try {
    await requireAuth();

    const { searchParams } = new URL(request.url);
    const parsed = catalogQuerySchema.safeParse({
      name: searchParams.get("name") ?? "",
      size: searchParams.get("size") ?? "",
      color: searchParams.get("color") ?? "",
    });
    if (!parsed.success) {
      return fail(zodFirstErrorMessage(parsed.error), 400);
    }
    const name = parsed.data.name.trim();
    const size = parsed.data.size.trim();
    const color = parsed.data.color.trim();

    const where: Prisma.ProductWhereInput = {
      isActive: true,
    };

    if (name) {
      where.name = { contains: name, mode: "insensitive" };
    }

    if (size || color) {
      where.variants = {
        some: {
          ...(size ? { size } : {}),
          ...(color ? { color } : {}),
        },
      };
    }

    const products = await db.product.findMany({
      where,
      include: {
        variants: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return ok(products);
  } catch (error) {
    return mapAuthError(error);
  }
}

import { mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { parseProductIdParams } from "@/server/controllers/admin/products.controller";
import { getActorStoreId } from "@/server/auth/permissions";
import { parseJsonBody } from "@/server/validation/request";
import { imageUrlSchema } from "@/server/validation/common";
import { db } from "@/server/db/client";

export const PATCH = withAdminRoute(async (request, context, user) => {
  try {
    const { id } = parseProductIdParams(await context.params);
    const body = (await parseJsonBody(request)) as { imageUrl?: string };
    const imageUrl = imageUrlSchema
      .refine((value) => value.length > 0, { message: "URL da imagem inválida." })
      .parse(body.imageUrl ?? "");
    const storeId = getActorStoreId(user);

    const product = await db.product.findFirst({
      where: { id, storeId },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
    if (!product) {
      return Response.json({ message: "Produto não encontrado." }, { status: 404 });
    }

    const existingUrls = product.images.map((img) => img.url);
    const nextImages = [...existingUrls, imageUrl];

    await db.$transaction(async (tx) => {
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productImage.createMany({
        data: nextImages.map((url, index) => ({
          productId: id,
          url,
          sortOrder: index,
        })),
      });
    });

    return ok({ ok: true });
  } catch (error) {
    return mapRouteError(error, {
      request,
      fallbackMessage: "Não foi possível adicionar a imagem no produto.",
    });
  }
});

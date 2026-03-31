import { fail, mapRouteError, ok } from "@/lib/api";
import { findCatalogProductById } from "@/server/repositories/product.repository";
import { findResellerPublicBySlug } from "@/server/repositories/user.repository";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const resellerSlug = (searchParams.get("resellerSlug") ?? "").trim();
    const productId = (searchParams.get("productId") ?? "").trim();
    if (!resellerSlug || !productId) return fail("Parâmetros inválidos.", 400);
    const reseller = await findResellerPublicBySlug(resellerSlug);
    if (!reseller?.storeId) return fail("Revendedora não encontrada.", 404);
    const product = await findCatalogProductById(reseller.storeId, productId);
    if (!product) return fail("Produto não encontrado.", 404);
    return ok({
      id: product.id,
      name: product.name,
      description: product.description,
      images: product.images.map((img) => img.url),
      variants: product.variants.map((v) => ({
        id: v.id,
        size: v.size,
        color: v.color,
        stockQuantity: v.stockQuantity,
        resellerPrice: Number(v.resellerPrice),
      })),
    });
  } catch (error) {
    return mapRouteError(error, { request, fallbackMessage: "Erro ao carregar produto." });
  }
}

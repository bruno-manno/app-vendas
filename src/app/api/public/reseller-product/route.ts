import { fail, mapRouteError, ok } from "@/lib/api";
import { getCatalogProductById } from "@/server/services/product.service";
import { findResellerPublicBySlug } from "@/server/repositories/user.repository";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const resellerSlug = (searchParams.get("resellerSlug") ?? "").trim();
    const productId = (searchParams.get("productId") ?? "").trim();
    if (!resellerSlug || !productId) return fail("Parâmetros inválidos.", 400);
    const reseller = await findResellerPublicBySlug(resellerSlug);
    if (!reseller?.storeId) return fail("Revendedora não encontrada.", 404);
    const product = await getCatalogProductById(reseller.storeId, productId);
    if (!product) return fail("Produto não encontrado.", 404);
    const { costPrice, ...publicProduct } = product;
    void costPrice;
    return ok(publicProduct);
  } catch (error) {
    return mapRouteError(error, { request, fallbackMessage: "Erro ao carregar produto." });
  }
}

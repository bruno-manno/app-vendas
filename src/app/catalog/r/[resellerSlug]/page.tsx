import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicResellerCatalogGrid } from "@/components/catalog/PublicResellerCatalogGrid";
import type { Product, ProductVariant } from "@/lib/types";
import type { CatalogProductClient } from "@/server/services/product.service";
import { getPublicCatalogProductsForStore } from "@/server/services/product.service";
import { findResellerPublicBySlug } from "@/server/repositories/user.repository";

type Props = { params: Promise<{ resellerSlug: string }> };

function toProduct(c: Omit<CatalogProductClient, "costPrice">): Product {
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    basePrice: c.basePrice,
    imageUrl: c.imageUrl,
    images: c.images,
    variants: c.variants.map(
      (v): ProductVariant => ({
        id: v.id,
        size: v.size,
        color: v.color,
        stockQuantity: v.stockQuantity,
        resellerPrice: Number(v.resellerPrice),
      }),
    ),
  };
}

export default async function ResellerSharedCatalogPage({ params }: Props) {
  const { resellerSlug } = await params;
  const reseller = await findResellerPublicBySlug(resellerSlug);
  if (!reseller?.storeId) notFound();
  const rows = await getPublicCatalogProductsForStore(reseller.storeId);
  const available = rows.filter((p) => p.variants.some((v) => v.stockQuantity > 0));
  const products = available.map(toProduct);
  const shareMessage =
    reseller.shareMessage?.trim() ||
    "Olá! Veja os produtos disponíveis no meu catálogo: {link}";

  return (
    <main className="mx-auto w-full max-w-6xl p-4 pb-24 sm:pb-28">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            Catálogo - {reseller.name}
          </h1>
        </div>
        <Link
          href="/login"
          className="shrink-0 self-start rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-100 dark:hover:bg-zinc-900"
        >
          Entrar
        </Link>
      </div>

      <div className="mt-6">
        {products.length === 0 ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Nenhum produto disponível</p>
        ) : (
          <PublicResellerCatalogGrid
            resellerSlug={resellerSlug}
            shareMessage={shareMessage}
            products={products}
          />
        )}
      </div>
    </main>
  );
}

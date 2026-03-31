import Link from "next/link";
import { notFound } from "next/navigation";
import { findPublicCatalogProductsByStoreId } from "@/server/repositories/product.repository";
import { findResellerPublicBySlug } from "@/server/repositories/user.repository";

type Props = { params: Promise<{ resellerSlug: string }> };

export default async function ResellerSharedCatalogPage({ params }: Props) {
  const { resellerSlug } = await params;
  const reseller = await findResellerPublicBySlug(resellerSlug);
  if (!reseller?.storeId) notFound();
  const products = await findPublicCatalogProductsByStoreId(reseller.storeId);
  const availableProducts = products.filter((product) =>
    product.variants.some((variant) => variant.stockQuantity > 0),
  );

  return (
    <main className="mx-auto w-full max-w-6xl p-4">
      <h1 className="text-2xl font-semibold">Catálogo da revendedora {reseller.name}</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Escolha um produto para selecionar variante e finalizar via Stripe.
      </p>
      {availableProducts.length === 0 ? <p className="mt-4 text-sm">Nenhum produto disponível</p> : null}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {availableProducts.map((product) => (
          <article key={product.id} className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="font-medium">{product.name}</h2>
            <Link
              href={`/catalog/r/${resellerSlug}/product/${product.id}`}
              className="mt-3 inline-flex rounded-lg bg-zinc-900 px-3 py-2 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Ver produto
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}

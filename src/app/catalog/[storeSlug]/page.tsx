import Link from "next/link";
import { notFound } from "next/navigation";
import { FloatingCartButton } from "@/components/public/FloatingCartButton";
import { getWhatsappNumberEnv } from "@/lib/env";
import { isValidPublicSlug } from "@/lib/public/slug";
import { findPublicCatalogProductsByStoreId } from "@/server/repositories/product.repository";
import { findStoreByPublicSlug } from "@/server/repositories/store.repository";

export const revalidate = 60;

type Props = {
  params: Promise<{ storeSlug: string }>;
};

function getWhatsappNumber() {
  return getWhatsappNumberEnv();
}

export default async function PublicCatalogPage({ params }: Props) {
  const { storeSlug } = await params;
  if (!isValidPublicSlug(storeSlug)) notFound();

  const store = await findStoreByPublicSlug(storeSlug);

  if (!store) notFound();
  const whatsappNumber = getWhatsappNumber();

  const products = await findPublicCatalogProductsByStoreId(store.id);

  const inStockProducts: typeof products = [];
  const outOfStockProducts: typeof products = [];

  for (const product of products) {
    const totalStock = product.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
    if (totalStock <= 0) outOfStockProducts.push(product);
    else inStockProducts.push(product);
  }

  const orderedProducts = [...inStockProducts, ...outOfStockProducts];

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-6 sm:mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 sm:text-4xl">{store.name}</h1>
        <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400">Catálogo público de produtos</p>
      </header>

      {orderedProducts.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
          Nenhum produto ativo disponível no momento.
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {orderedProducts.map((product) => {
            const prices = product.variants.map((variant) => Number(variant.resellerPrice));
            const minPrice = prices.length ? Math.min(...prices) : 0;
            const totalStock = product.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
            const isOutOfStock = totalStock <= 0;
            const coverUrl = product.images[0]?.url;

            return (
              <article
                key={product.id}
                className="flex h-full flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="relative aspect-[3/2] w-full bg-zinc-100 dark:bg-zinc-900 sm:aspect-[4/3]">
                  {coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={coverUrl} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-zinc-500">Sem imagem</div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">{product.name}</h2>
                  <p className="text-base text-zinc-600 dark:text-zinc-400">
                    Preço público: R$ {minPrice.toFixed(2)}
                  </p>
                  {isOutOfStock ? (
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Fora de estoque</p>
                  ) : null}
                  <div className="mt-auto pt-1">
                    <Link
                      href={`/p/${store.slug}/${product.slug}`}
                      className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-zinc-900 px-4 py-3.5 text-base font-semibold text-white transition hover:bg-zinc-700 active:scale-[0.99] dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                    >
                      Ver Produto
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
      <FloatingCartButton whatsappNumber={whatsappNumber} />
    </main>
  );
}

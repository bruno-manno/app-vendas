import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidPublicSlug } from "@/lib/public/slug";
import { db } from "@/server/db/client";

type Props = {
  params: Promise<{ storeSlug: string }>;
};

export default async function PublicCatalogPage({ params }: Props) {
  const { storeSlug } = await params;
  if (!isValidPublicSlug(storeSlug)) notFound();

  const store = await db.store.findUnique({
    where: { slug: storeSlug },
    select: { id: true, name: true, slug: true },
  });

  if (!store) notFound();

  const products = await db.product.findMany({
    where: {
      storeId: store.id,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      imageUrl: true,
      variants: {
        select: {
          resellerPrice: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{store.name}</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Catálogo público de produtos</p>
      </header>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
          Nenhum produto ativo disponível no momento.
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const prices = product.variants.map((variant) => Number(variant.resellerPrice));
            const minPrice = prices.length ? Math.min(...prices) : 0;

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="relative aspect-[4/3] w-full bg-zinc-100 dark:bg-zinc-900">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-zinc-500">Sem imagem</div>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{product.name}</h2>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Preço revendedora: R$ {minPrice.toFixed(2)}
                  </p>
                  <div className="mt-auto pt-2">
                    <Link
                      href={`/p/${store.slug}/${product.slug}`}
                      className="inline-flex w-full items-center justify-center rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                    >
                      Ver produto
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

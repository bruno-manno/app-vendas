import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCartButton } from "@/components/public/AddToCartButton";
import { FloatingCartButton } from "@/components/public/FloatingCartButton";
import { ProductShareButton } from "@/components/public/ProductShareButton";
import { isValidPublicSlug } from "@/lib/public/slug";
import { db } from "@/server/db/client";

type Props = {
  params: Promise<{ storeSlug: string; productSlug: string }>;
  searchParams: Promise<{ size?: string | string[]; color?: string | string[] }>;
};

function getWhatsappNumber() {
  const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? process.env.WHATSAPP_NUMBER ?? "";
  return raw.replace(/\D/g, "");
}

function readQueryValue(value?: string | string[]) {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return "";
}

function buildSelfLink(basePath: string, selectedSize?: string, selectedColor?: string) {
  const query = new URLSearchParams();
  if (selectedSize) query.set("size", selectedSize);
  if (selectedColor) query.set("color", selectedColor);
  const queryString = query.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { storeSlug, productSlug } = await params;
  const query = await searchParams;
  if (!isValidPublicSlug(storeSlug) || !isValidPublicSlug(productSlug)) {
    return {
      title: "Produto não encontrado - App Vendas",
    };
  }

  const product = await db.product.findFirst({
    where: {
      slug: productSlug,
      isActive: true,
      store: { slug: storeSlug },
    },
    select: {
      name: true,
      description: true,
      imageUrl: true,
      store: { select: { name: true } },
    },
  });

  if (!product) {
    return {
      title: "Produto não encontrado - App Vendas",
    };
  }

  const selectedSize = readQueryValue(query.size);
  const selectedColor = readQueryValue(query.color);
  const pagePath = buildSelfLink(`/p/${storeSlug}/${productSlug}`, selectedSize, selectedColor);
  const metadataDescription =
    product.description ?? `Veja este produto no catálogo da ${product.store.name}.`;

  return {
    title: `${product.name} - ${product.store.name}`,
    description: metadataDescription,
    alternates: {
      canonical: pagePath,
    },
    openGraph: {
      title: `${product.name} - ${product.store.name}`,
      description: metadataDescription,
      type: "website",
      locale: "pt_BR",
      url: pagePath,
      siteName: "App Vendas",
      images: product.imageUrl ? [product.imageUrl] : [],
    },
    twitter: {
      card: product.imageUrl ? "summary_large_image" : "summary",
      title: `${product.name} - ${product.store.name}`,
      description: metadataDescription,
      images: product.imageUrl ? [product.imageUrl] : [],
    },
  };
}

export default async function PublicProductPage({ params, searchParams }: Props) {
  const { storeSlug, productSlug } = await params;
  const query = await searchParams;
  if (!isValidPublicSlug(storeSlug) || !isValidPublicSlug(productSlug)) notFound();

  const product = await db.product.findFirst({
    where: {
      slug: productSlug,
      isActive: true,
      store: { slug: storeSlug },
    },
    include: {
      store: {
        select: {
          name: true,
          slug: true,
        },
      },
      variants: true,
    },
  });

  if (!product) notFound();

  const allSizes = Array.from(new Set(product.variants.map((variant) => variant.size)));
  const allColors = Array.from(new Set(product.variants.map((variant) => variant.color)));
  const availableVariants = product.variants.filter((variant) => variant.stockQuantity > 0);
  const selectedSize = readQueryValue(query.size);
  const selectedColor = readQueryValue(query.color);
  const selectedVariant =
    product.variants.find(
      (variant) =>
        variant.size.toLowerCase() === selectedSize.toLowerCase() &&
        variant.color.toLowerCase() === selectedColor.toLowerCase(),
    ) ??
    product.variants.find((variant) => variant.size.toLowerCase() === selectedSize.toLowerCase()) ??
    product.variants.find((variant) => variant.color.toLowerCase() === selectedColor.toLowerCase()) ??
    null;
  const prices = availableVariants.map((variant) => Number(variant.resellerPrice));
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const stockStatus = selectedVariant
    ? selectedVariant.stockQuantity > 0
      ? "Disponível"
      : "Esgotado"
    : availableVariants.length > 0
      ? "Disponível"
      : "Esgotado";

  const whatsappNumber = getWhatsappNumber();
  const variantMessagePart = selectedVariant
    ? ` tamanho ${selectedVariant.size} cor ${selectedVariant.color}`
    : selectedSize
      ? ` tamanho ${selectedSize}`
      : selectedColor
        ? ` cor ${selectedColor}`
        : "";
  const whatsappMessage = `Olá! Quero comprar o ${product.name}${variantMessagePart}`;
  const whatsappLink = whatsappNumber && stockStatus === "Disponível"
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`
    : "";
  const productPath = `/p/${product.store.slug}/${product.slug}`;
  const cartSelectedVariant = selectedVariant ?? availableVariants[0] ?? null;
  const cartSize = cartSelectedVariant?.size ?? (selectedSize || undefined);
  const cartColor = cartSelectedVariant?.color ?? (selectedColor || undefined);
  const cartLink = buildSelfLink(productPath, cartSize, cartColor);
  const cartPrice = Number(cartSelectedVariant?.resellerPrice ?? minPrice);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <nav className="mb-4">
        <Link
          href={`/catalog/${product.store.slug}`}
          className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline dark:text-zinc-300"
        >
          Voltar para catálogo
        </Link>
      </nav>

      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <div className="relative aspect-[4/3] w-full bg-zinc-100 dark:bg-zinc-900">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-zinc-500">Sem imagem</div>
          )}
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          <header>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{product.name}</h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Loja: {product.store.name}</p>
          </header>

          {product.description ? (
            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{product.description}</p>
          ) : null}

          <div className="rounded-xl bg-zinc-100 p-4 dark:bg-zinc-900">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Preço revendedora</p>
            <p className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">R$ {minPrice.toFixed(2)}</p>
          </div>

          <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="text-xs uppercase tracking-wide text-zinc-500">Status</p>
            <p className="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-100">{stockStatus}</p>
          </div>

          <div className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="text-xs uppercase tracking-wide text-zinc-500">Selecionar variante</p>
            <div>
              <p className="mb-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">Tamanho</p>
              <div className="flex flex-wrap gap-2">
                {allSizes.map((size) => (
                  <Link
                    key={size}
                    href={buildSelfLink(productPath, size, selectedColor)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      selectedSize.toLowerCase() === size.toLowerCase()
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                        : "border-zinc-300 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
                    }`}
                  >
                    {size}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-zinc-800 dark:text-zinc-200">Cor</p>
              <div className="flex flex-wrap gap-2">
                {allColors.map((color) => (
                  <Link
                    key={color}
                    href={buildSelfLink(productPath, selectedSize, color)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      selectedColor.toLowerCase() === color.toLowerCase()
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                        : "border-zinc-300 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
                    }`}
                  >
                    {color}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="text-xs uppercase tracking-wide text-zinc-500">Tamanhos</p>
              <p className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {allSizes.length ? allSizes.join(", ") : "Indisponível"}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              <p className="text-xs uppercase tracking-wide text-zinc-500">Cores</p>
              <p className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {allColors.length ? allColors.join(", ") : "Indisponível"}
              </p>
            </div>
          </div>

          {selectedVariant ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100">
              Variante selecionada: {selectedVariant.size} / {selectedVariant.color}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              price={cartPrice}
              variants={{ size: cartSize, color: cartColor }}
              link={cartLink}
              disabled={stockStatus === "Esgotado"}
            />
            {whatsappLink ? (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 active:scale-[0.99]"
              >
                Comprar pelo WhatsApp
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex w-full items-center justify-center rounded-xl bg-zinc-300 px-4 py-3 text-sm font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {stockStatus === "Esgotado" ? "Produto esgotado" : "WhatsApp indisponível"}
              </button>
            )}
            <ProductShareButton productName={product.name} />
          </div>
        </div>
      </section>
      <FloatingCartButton whatsappNumber={whatsappNumber} />
    </main>
  );
}

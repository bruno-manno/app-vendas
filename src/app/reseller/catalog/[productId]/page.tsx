"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProductVariantPdp } from "@/components/reseller/ProductVariantPdp";
import { addToResellerCart } from "@/lib/resellerCartStorage";
import type { Product, ProductVariant } from "@/lib/types";

type ApiProduct = Product & { basePrice?: number | null };

function mapVariant(v: { id: string; size: string; color: string; stockQuantity: number; resellerPrice: unknown }): ProductVariant {
  return { id: v.id, size: v.size, color: v.color, stockQuantity: v.stockQuantity, resellerPrice: Number(v.resellerPrice) };
}

export default function ResellerCatalogProductPage() {
  const params = useParams();
  const id = typeof params.productId === "string" ? params.productId : "";
  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [resellerSlug, setResellerSlug] = useState("");
  const [shareMessage, setShareMessage] = useState(
    "Olá! Veja os produtos disponíveis no meu catálogo: {link}",
  );
  const [mainImage, setMainImage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/reseller/products/${id}`);
      const data = (await response.json()) as ApiProduct;
      if (!response.ok) throw new Error();
      setProduct({ ...data, variants: (data.variants ?? []).map(mapVariant) });
      const imgs = data.images?.length ? data.images : data.imageUrl ? [data.imageUrl] : [];
      setMainImage(imgs[0] ?? null);
      setError(null);
    } catch {
      setError("Erro ao carregar o produto");
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const run = async () => {
      try {
        const response = await fetch("/api/auth/me");
        const data = (await response.json()) as { resellerSlug?: string; shareMessage?: string };
        if (response.ok) {
          setResellerSlug(data.resellerSlug ?? "");
          if (data.shareMessage?.trim()) setShareMessage(data.shareMessage);
        }
      } catch {}
    };
    void run();
  }, []);

  const shareUrl =
    typeof window !== "undefined" && product && resellerSlug
      ? `${window.location.origin}/catalog/r/${resellerSlug}/product/${product.id}`
      : "";

  const images = useMemo(
    () => (product?.images?.length ? product.images : product?.imageUrl ? [product.imageUrl] : []),
    [product],
  );
  const priceLabel =
    product?.basePrice != null
      ? `R$ ${Number(product.basePrice).toFixed(2)}`
      : product?.variants.length
        ? `a partir de R$ ${Math.min(...product.variants.map((v) => Number(v.resellerPrice))).toFixed(2)}`
        : "—";

  if (loading) return <p className="p-4 text-sm">Carregando produtos...</p>;
  if (error || !product) return <p className="p-4 text-sm text-red-600">{error ?? "Produto não encontrado."}</p>;

  return (
    <div className="mx-auto max-w-3xl p-4">
      <Link href="/reseller/catalog" className="text-sm">← Catálogo</Link>
      <div className="mt-3 grid gap-4 md:grid-cols-2 md:items-start">
        <div className="mx-auto w-full max-w-[260px] md:mx-0 md:max-w-[280px]">
          <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
            {mainImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mainImage} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-zinc-500">Sem imagem</div>
            )}
          </div>
          {images.length > 1 ? (
            <div className="mt-2 flex flex-wrap justify-center gap-1.5 md:justify-start">
              {images.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setMainImage(url)}
                  className={`h-11 w-11 overflow-hidden rounded-md border-2 ${mainImage === url ? "border-zinc-900 dark:border-zinc-100" : "border-transparent"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <h1 className="text-xl font-semibold">{product.name}</h1>
          <p className="mt-1 text-lg font-medium">{priceLabel}</p>
          {product.description ? <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{product.description}</p> : null}
          <div className="mt-6">
            <ProductVariantPdp
              key={product.id}
              productId={product.id}
              productName={product.name}
              variants={product.variants}
              onAddToCart={(item) => {
                addToResellerCart(item);
                setToast("Item adicionado ao carrinho.");
                setTimeout(() => setToast(null), 2500);
              }}
            />
          </div>
        </div>
      </div>
      {toast ? <p className="mt-3 text-sm text-emerald-700">{toast}</p> : null}
      <Link href="/reseller/cart" className="mt-4 inline-flex w-full justify-center rounded-lg border px-4 py-2.5 text-sm font-medium">
        Ver carrinho
      </Link>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          className="w-full rounded-lg border px-4 py-2.5 text-sm font-medium"
          disabled={!shareUrl}
          onClick={() => {
            if (!shareUrl) return;
            void navigator.clipboard.writeText(shareUrl);
            setToast("Link copiado.");
          }}
        >
          Copiar link
        </button>
        <button
          type="button"
          className="w-full rounded-lg border px-4 py-2.5 text-sm font-medium"
          disabled={!shareUrl}
          onClick={() => {
            if (!shareUrl) return;
            const text = shareMessage.includes("{link}")
              ? shareMessage.replace("{link}", shareUrl)
              : `${shareMessage} ${shareUrl}`;
            if (navigator.share) {
              void navigator.share({ title: product.name, text, url: shareUrl });
            } else {
              void navigator.clipboard.writeText(shareUrl);
              setToast("Link copiado para compartilhar.");
            }
          }}
        >
          Compartilhar produto
        </button>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ProductVariantPdp } from "@/components/reseller/ProductVariantPdp";
import type { Product, ProductVariant } from "@/lib/types";
import { addToResellerCart } from "@/lib/resellerCartStorage";

type ApiProduct = Product & { basePrice?: number | null };

function mapVariant(v: { id: string; size: string; color: string; stockQuantity: number; resellerPrice: unknown }): ProductVariant {
  return {
    id: v.id,
    size: v.size,
    color: v.color,
    stockQuantity: v.stockQuantity,
    resellerPrice: Number(v.resellerPrice),
  };
}

export default function ResellerProductPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mainImage, setMainImage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/reseller/products/${id}`);
      const data: unknown = await response.json();
      if (!response.ok) {
        setProduct(null);
        setError(
          typeof data === "object" && data && "message" in data && typeof (data as { message: string }).message === "string"
            ? (data as { message: string }).message
            : "Erro ao carregar o produto",
        );
        return;
      }
      const p = data as ApiProduct;
      const variants = (p.variants ?? []).map(mapVariant);
      setProduct({
        ...p,
        variants,
        imageUrl: p.imageUrl ?? p.images?.[0] ?? null,
      });
      const imgs = p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : [];
      setMainImage(imgs[0] ?? null);
    } catch {
      setProduct(null);
      setError("Erro ao carregar o produto");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando produtos...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl p-4">
        <p className="text-sm text-red-700 dark:text-red-400" role="alert">
          {error ?? "Produto não encontrado."}
        </p>
        <Link href="/reseller/catalog" className="mt-4 inline-block text-sm font-medium text-zinc-900 underline dark:text-zinc-100">
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : [];
  const priceLabel =
    product.basePrice != null
      ? `R$ ${Number(product.basePrice).toFixed(2)}`
      : product.variants.length > 0
        ? `a partir de R$ ${Math.min(...product.variants.map((v) => v.resellerPrice)).toFixed(2)}`
        : "—";

  return (
    <div className="mx-auto max-w-3xl p-4">
      <Link href="/reseller/catalog" className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
        ← Catálogo
      </Link>

      {toast && (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" role="status">
          {toast}
        </p>
      )}

      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
            {mainImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mainImage} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-zinc-500">Sem imagem</div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setMainImage(url)}
                  className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${mainImage === url ? "border-zinc-900 dark:border-zinc-100" : "border-transparent"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">{product.name}</h1>
          <p className="mt-2 text-lg font-medium text-zinc-800 dark:text-zinc-200">{priceLabel}</p>
          {product.description && (
            <p className="mt-4 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-400">{product.description}</p>
          )}

          <div className="mt-6">
            <ProductVariantPdp
              productId={product.id}
              productName={product.name}
              variants={product.variants}
              onAddToCart={(item) => {
                addToResellerCart({
                  productId: item.productId,
                  variantId: item.variantId,
                  productName: item.productName,
                  size: item.size,
                  color: item.color,
                  unitPrice: item.unitPrice,
                  quantity: item.quantity,
                });
                setToast("Item adicionado ao carrinho.");
                setTimeout(() => setToast(null), 3000);
              }}
            />
          </div>

          <Link
            href="/reseller/cart"
            className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
          >
            Ver carrinho
          </Link>
        </div>
      </div>
    </div>
  );
}

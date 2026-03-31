"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { ProductVariant } from "@/lib/types";

type ProductPayload = {
  id: string;
  name: string;
  description?: string | null;
  images?: string[];
  variants: ProductVariant[];
};

export default function SharedProductPage() {
  const params = useParams();
  const resellerSlug = typeof params.resellerSlug === "string" ? params.resellerSlug : "";
  const productId = typeof params.productId === "string" ? params.productId : "";
  const [product, setProduct] = useState<ProductPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [mainImage, setMainImage] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/public/reseller-product?resellerSlug=${resellerSlug}&productId=${productId}`);
        const data = (await response.json()) as ProductPayload;
        if (!response.ok) throw new Error();
        setProduct(data);
        const imgs = data.images?.length ? data.images : [];
        setMainImage(imgs[0] ?? null);
      } catch {
        setError("Erro ao carregar produto");
      } finally {
        setLoading(false);
      }
    };
    if (resellerSlug && productId) void run();
  }, [resellerSlug, productId]);

  const variant = useMemo(
    () => product?.variants.find((v) => v.color === color && v.size === size),
    [product, color, size],
  );
  const colors = useMemo(
    () => [...new Set((product?.variants ?? []).map((v) => v.color))],
    [product?.variants],
  );
  const sizes = useMemo(
    () => [...new Set((product?.variants ?? []).filter((v) => v.color === color).map((v) => v.size))],
    [product?.variants, color],
  );

  async function checkout() {
    if (!variant || variant.stockQuantity <= 0) return;
    setProcessing(true);
    try {
      const response = await fetch("/api/public/checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resellerSlug,
          items: [{ variantId: variant.id, quantity: qty }],
        }),
      });
      const data = (await response.json()) as { checkoutUrl?: string; url?: string; message?: string };
      if (!response.ok) {
        setError(data.message ?? "Erro ao finalizar pedido");
        return;
      }
      const redirectUrl = data.checkoutUrl ?? data.url;
      if (!redirectUrl) {
        setError("Erro ao finalizar pedido");
        return;
      }
      window.location.href = redirectUrl;
    } catch {
      setError("Erro ao finalizar pedido");
    } finally {
      setProcessing(false);
    }
  }

  if (loading) return <p className="p-4 text-sm">Carregando produtos...</p>;
  if (error || !product) return <p className="p-4 text-sm text-red-600">{error ?? "Produto não encontrado."}</p>;

  return (
    <main className="mx-auto max-w-3xl p-4">
      <Link href={`/catalog/r/${resellerSlug}`} className="text-sm">← Voltar</Link>
      <h1 className="mt-3 text-xl font-semibold">{product.name}</h1>
      {product.description ? <p className="mt-2 text-sm text-zinc-600">{product.description}</p> : null}
      <div className="mt-4">
        <div className="relative aspect-square overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
          {mainImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mainImage} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-zinc-500">Sem imagem</div>
          )}
        </div>
        {(product.images?.length ?? 0) > 1 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {product.images?.map((url) => (
              <button
                key={url}
                type="button"
                onClick={() => setMainImage(url)}
                className={`h-14 w-14 overflow-hidden rounded-lg border-2 ${mainImage === url ? "border-zinc-900 dark:border-zinc-100" : "border-transparent"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <select className="rounded-lg border p-2.5" value={color} onChange={(e) => setColor(e.target.value)}>
          <option value="">Cor</option>
          {colors.map((c) => {
            const hasStock = (product.variants ?? []).some((v) => v.color === c && v.stockQuantity > 0);
            return <option key={c} value={c} disabled={!hasStock}>{hasStock ? `${c} — disponível` : `${c} — esgotado`}</option>;
          })}
        </select>
        <select className="rounded-lg border p-2.5" value={size} onChange={(e) => setSize(e.target.value)} disabled={!color}>
          <option value="">Tamanho</option>
          {sizes.map((s) => {
            const matched = (product.variants ?? []).find((v) => v.color === color && v.size === s);
            const stock = matched?.stockQuantity ?? 0;
            return <option key={s} value={s} disabled={stock <= 0}>{stock > 0 ? `${s} — disponível` : `${s} — esgotado`}</option>;
          })}
        </select>
      </div>
      <p className="mt-3 text-sm">{variant ? (variant.stockQuantity > 0 ? `Estoque disponível: ${variant.stockQuantity}` : "Sem estoque") : "Selecione uma variante."}</p>
      <input type="number" min={1} max={variant?.stockQuantity ?? 1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="mt-3 w-24 rounded-lg border p-2" />
      <button
        type="button"
        disabled={!variant || variant.stockQuantity <= 0 || processing}
        onClick={() => void checkout()}
        className="mt-4 w-full rounded-lg bg-zinc-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
      >
        {processing ? "Processando pagamento..." : "Finalizar pedido"}
      </button>
    </main>
  );
}

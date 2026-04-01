"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ProductVariantPdp } from "@/components/reseller/ProductVariantPdp";
import { addToResellerCart } from "@/lib/resellerCartStorage";
import {
  addToSharedCatalogCart,
  loadSharedCatalogCart,
  SHARED_CATALOG_CART_CHANGED_EVENT,
} from "@/lib/sharedCatalogCartStorage";
import {
  normalizeQtyKeyInput,
  parseCommittedQty,
  qtyFieldIsSubmittable,
  qtyInputExceedsMax,
} from "@/lib/qtyInput";
import type { Product, ProductVariant } from "@/lib/types";

type ApiProduct = Product & { basePrice?: number | null };

type Props = {
  product: Product;
  onCartMessage?: (message: string) => void;
  resellerSlug?: string;
  shareMessage?: string;
  /** Visitante: carrinho local + checkout Stripe no catálogo público (não mistura com carrinho da revendedora logada). */
  publicCatalog?: { resellerSlug: string };
};

function mapVariant(v: {
  id: string;
  size: string;
  color: string;
  stockQuantity: number;
  resellerPrice: unknown;
}): ProductVariant {
  return {
    id: v.id,
    size: v.size,
    color: v.color,
    stockQuantity: v.stockQuantity,
    resellerPrice: Number(v.resellerPrice),
  };
}

function displayBasePrice(product: Product): string {
  if (product.basePrice != null && !Number.isNaN(Number(product.basePrice))) {
    return `R$ ${Number(product.basePrice).toFixed(2)}`;
  }
  const prices = product.variants.map((v) => Number(v.resellerPrice));
  const minPrice = prices.length ? Math.min(...prices) : 0;
  return `a partir de R$ ${minPrice.toFixed(2)}`;
}

function inStockVariants(variants: ProductVariant[]) {
  return variants.filter((v) => v.stockQuantity > 0);
}

export function CatalogProductCard({
  product,
  onCartMessage,
  resellerSlug = "",
  shareMessage = "Olá! Veja os produtos disponíveis no meu catálogo: {link}",
  publicCatalog,
}: Props) {
  const effectiveSlug = publicCatalog?.resellerSlug ?? resellerSlug;
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [quickQtyInput, setQuickQtyInput] = useState("1");

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<ApiProduct | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [mainImage, setMainImage] = useState<string | null>(null);
  /** Unidades deste produto no carrinho público (soma de todas as variantes). */
  const [sharedBagQty, setSharedBagQty] = useState(0);

  useEffect(() => {
    if (!publicCatalog) return;
    const slug = publicCatalog.resellerSlug;
    const sync = () => {
      const n = loadSharedCatalogCart(slug)
        .filter((l) => l.productId === product.id)
        .reduce((sum, l) => sum + l.quantity, 0);
      setSharedBagQty(n);
    };
    sync();
    window.addEventListener(SHARED_CATALOG_CART_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SHARED_CATALOG_CART_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [publicCatalog, product.id]);

  const openDetail = useCallback(() => {
    setQuickAddOpen(false);
    setDetailOpen(true);
  }, []);

  useEffect(() => {
    if (!detailOpen) return;
    let cancelled = false;
    const run = async () => {
      setDetailLoading(true);
      setDetailError(null);
      setDetailProduct(null);
      try {
        const detailUrl = publicCatalog
          ? `/api/public/reseller-product?resellerSlug=${encodeURIComponent(publicCatalog.resellerSlug)}&productId=${encodeURIComponent(product.id)}`
          : `/api/reseller/products/${product.id}`;
        const response = await fetch(detailUrl);
        const data = (await response.json()) as ApiProduct;
        if (!response.ok) throw new Error();
        if (cancelled) return;
        const mapped: ApiProduct = {
          ...data,
          variants: (data.variants ?? []).map(mapVariant),
        };
        setDetailProduct(mapped);
        const imgs = data.images?.length ? data.images : data.imageUrl ? [data.imageUrl] : [];
        setMainImage(imgs[0] ?? null);
      } catch {
        if (!cancelled) {
          setDetailError("Erro ao carregar o produto.");
          setDetailProduct(null);
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [detailOpen, product.id, publicCatalog]);

  const detailImages = useMemo(
    () =>
      detailProduct?.images?.length
        ? detailProduct.images
        : detailProduct?.imageUrl
          ? [detailProduct.imageUrl]
          : [],
    [detailProduct],
  );

  const detailPriceLabel =
    detailProduct?.basePrice != null
      ? `R$ ${Number(detailProduct.basePrice).toFixed(2)}`
      : detailProduct?.variants.length
        ? `a partir de R$ ${Math.min(...detailProduct.variants.map((v) => Number(v.resellerPrice))).toFixed(2)}`
        : "—";

  const shareUrl =
    typeof window !== "undefined" && detailProduct && effectiveSlug
      ? `${window.location.origin}/catalog/r/${effectiveSlug}/product/${detailProduct.id}`
      : "";

  const available = useMemo(() => inStockVariants(product.variants), [product.variants]);

  const colors = useMemo(
    () => [...new Set(available.map((v) => v.color))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [available],
  );

  const sizesForColor = useMemo(() => {
    if (!color) {
      return [...new Set(available.map((v) => v.size))].sort((a, b) => a.localeCompare(b, "pt-BR"));
    }
    return [
      ...new Set(available.filter((v) => v.color === color).map((v) => v.size)),
    ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [available, color]);

  const selectedVariant = useMemo(
    () => available.find((v) => v.color === color && v.size === size),
    [available, color, size],
  );

  useEffect(() => {
    if (!quickAddOpen) return;
    if (!selectedVariant) {
      setQuickQtyInput("1");
      return;
    }
    setQuickQtyInput((prev) => {
      if (prev === "") return prev;
      return String(parseCommittedQty(prev, selectedVariant.stockQuantity));
    });
  }, [quickAddOpen, selectedVariant]);

  function pushCart(variant: ProductVariant, qty = 1) {
    const line = {
      productId: product.id,
      variantId: variant.id,
      productName: product.name,
      size: variant.size,
      color: variant.color,
      unitPrice: Number(variant.resellerPrice),
      quantity: qty,
    };
    if (publicCatalog) {
      addToSharedCatalogCart(publicCatalog.resellerSlug, line);
    } else {
      addToResellerCart(line);
    }
    onCartMessage?.("Item adicionado ao carrinho.");
  }

  function openQuickAddModal() {
    setQuickQtyInput("1");
    if (available.length === 1) {
      const v = available[0]!;
      setColor(v.color);
      setSize(v.size);
    } else {
      setColor("");
      setSize("");
    }
    setQuickAddOpen(true);
  }

  function handleAddClick() {
    if (available.length === 0) return;
    openQuickAddModal();
  }

  function confirmQuickAdd() {
    if (!selectedVariant) return;
    const q = parseCommittedQty(quickQtyInput, selectedVariant.stockQuantity);
    pushCart(selectedVariant, q);
    setQuickAddOpen(false);
    setColor("");
    setSize("");
    setQuickQtyInput("1");
  }

  const canAddFromCatalog = available.length > 0;
  const quickQtyOverStock = Boolean(
    selectedVariant && qtyInputExceedsMax(quickQtyInput, selectedVariant.stockQuantity),
  );
  const sharedBagCountLabel = sharedBagQty >= 10 ? "9+" : String(sharedBagQty);

  return (
    <>
      <article className="flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <button
          type="button"
          className="relative block w-full shrink-0 cursor-pointer bg-zinc-100 text-left dark:bg-zinc-900"
          onClick={openDetail}
        >
          <div className="aspect-[3/4] w-full">
            {product.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.imageUrl}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                Sem imagem
              </div>
            )}
          </div>
        </button>
        <div className="flex flex-1 flex-col p-3">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-50">
            {product.name}
          </h3>
          <p className="mt-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
            {displayBasePrice(product)}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-md border border-zinc-300 px-2 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
              onClick={openDetail}
            >
              Ver mais
            </button>
            <button
              type="button"
              disabled={!canAddFromCatalog}
              className="inline-flex min-w-0 max-w-full items-center justify-center rounded-md bg-zinc-900 px-1.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
              onClick={() => handleAddClick()}
            >
              {publicCatalog ? (
                sharedBagQty > 0 ? (
                  <span className="inline-flex min-w-0 items-baseline justify-center whitespace-nowrap">
                    <span>Comprar</span>
                    <span className="ml-0.5 shrink-0 text-[0.65rem] font-semibold leading-none opacity-95 tabular-nums dark:opacity-90">
                      ({sharedBagCountLabel})
                    </span>
                  </span>
                ) : (
                  "Comprar"
                )
              ) : (
                "Adicionar"
              )}
            </button>
          </div>
        </div>
      </article>

      {quickAddOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-sm rounded-xl bg-white p-4 dark:bg-zinc-950">
            <h4 className="text-base font-semibold leading-snug text-zinc-900 dark:text-zinc-50 sm:text-lg">
              {product.name}
            </h4>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {available.length === 1
                ? "Confirme a quantidade desejada."
                : "Escolha cor, tamanho e quantidade."}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="min-w-0">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Cor</label>
                <select
                  className="mt-1 w-full min-w-0 rounded-lg border border-zinc-300 bg-white p-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  value={color}
                  onChange={(e) => {
                    const next = e.target.value;
                    setColor(next);
                    const validSizes = next
                      ? [...new Set(available.filter((v) => v.color === next).map((v) => v.size))]
                      : [];
                    setSize((prev) => (prev && validSizes.includes(prev) ? prev : ""));
                  }}
                >
                  <option value="">Selecione</option>
                  {colors.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">Tamanho</label>
                <select
                  className="mt-1 w-full min-w-0 rounded-lg border border-zinc-300 bg-white p-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  disabled={!color}
                >
                  <option value="">{color ? "Selecione" : "Cor"}</option>
                  {sizesForColor.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-3">
              <label
                className={`block text-xs font-medium ${quickQtyOverStock ? "text-red-600 dark:text-red-400" : "text-zinc-700 dark:text-zinc-300"}`}
                htmlFor={`quick-qty-${product.id}`}
              >
                Quantidade
              </label>
              <input
                id={`quick-qty-${product.id}`}
                type="number"
                min={1}
                max={selectedVariant ? selectedVariant.stockQuantity : 1}
                inputMode="numeric"
                disabled={!selectedVariant}
                value={selectedVariant ? quickQtyInput : "1"}
                onChange={(e) => {
                  const next = normalizeQtyKeyInput(e.target.value);
                  if (next !== null) setQuickQtyInput(next);
                }}
                onBlur={() => {
                  if (!selectedVariant) return;
                  setQuickQtyInput((prev) =>
                    String(parseCommittedQty(prev === "" ? "1" : prev, selectedVariant.stockQuantity)),
                  );
                }}
                className={`mt-1 w-full max-w-[120px] rounded-lg border bg-white p-2 text-sm disabled:opacity-50 dark:bg-zinc-900 ${
                  quickQtyOverStock
                    ? "border-red-500 text-red-600 dark:border-red-500 dark:text-red-400"
                    : "border-zinc-300 text-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
                }`}
              />
              {selectedVariant ? (
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Estoque: {selectedVariant.stockQuantity}
                </p>
              ) : null}
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="flex-1 rounded-lg border px-3 py-2.5 text-sm"
                onClick={() => {
                  setQuickAddOpen(false);
                  setColor("");
                  setSize("");
                  setQuickQtyInput("1");
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  !selectedVariant ||
                  !qtyFieldIsSubmittable(quickQtyInput, selectedVariant.stockQuantity)
                }
                className="flex-1 rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
                onClick={() => confirmQuickAdd()}
              >
                {publicCatalog ? "Comprar" : "Adicionar ao carrinho"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {detailOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-0 sm:p-4 sm:items-center"
          role="presentation"
          onClick={() => setDetailOpen(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white dark:rounded-xl dark:bg-zinc-950 sm:max-h-[90vh] sm:rounded-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="catalog-detail-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
              <h2
                id="catalog-detail-title"
                className="line-clamp-2 pr-2 text-lg font-semibold leading-snug text-zinc-900 dark:text-zinc-50"
              >
                {detailProduct?.name ?? product.name}
              </h2>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-2xl leading-none text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                aria-label="Fechar"
                onClick={() => setDetailOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
              {detailLoading ? (
                <p className="py-8 text-center text-sm text-zinc-600">Carregando produto...</p>
              ) : detailError ? (
                <p className="py-6 text-center text-sm text-red-600" role="alert">
                  {detailError}
                </p>
              ) : detailProduct ? (
                <>
                  <div className="mx-auto w-full max-w-[220px]">
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900">
                      {mainImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={mainImage} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                          Sem imagem
                        </div>
                      )}
                    </div>
                    {detailImages.length > 1 ? (
                      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                        {detailImages.map((url) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setMainImage(url)}
                            className={`h-10 w-10 overflow-hidden rounded-md border-2 ${mainImage === url ? "border-zinc-900 dark:border-zinc-100" : "border-transparent"}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt="" className="h-full w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <p className="mt-3 text-center text-base font-medium text-zinc-900 dark:text-zinc-50">
                    {detailPriceLabel}
                  </p>
                  {detailProduct.description ? (
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{detailProduct.description}</p>
                  ) : null}
                  <div className="mt-4">
                    <ProductVariantPdp
                      key={detailProduct.id}
                      productId={detailProduct.id}
                      productName={detailProduct.name}
                      variants={detailProduct.variants}
                      submitLabel={publicCatalog ? "Comprar" : undefined}
                      onAddToCart={(item) => {
                        if (publicCatalog) {
                          addToSharedCatalogCart(publicCatalog.resellerSlug, item);
                        } else {
                          addToResellerCart(item);
                        }
                        onCartMessage?.("Item adicionado ao carrinho.");
                      }}
                    />
                  </div>
                  {effectiveSlug ? (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        className="rounded-lg border px-3 py-2 text-xs font-medium"
                        disabled={!shareUrl}
                        onClick={() => {
                          if (!shareUrl) return;
                          void navigator.clipboard.writeText(shareUrl);
                          onCartMessage?.("Link copiado.");
                        }}
                      >
                        Copiar link
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border px-3 py-2 text-xs font-medium"
                        disabled={!shareUrl}
                        onClick={() => {
                          if (!shareUrl) return;
                          const text = shareMessage.includes("{link}")
                            ? shareMessage.replace("{link}", shareUrl)
                            : `${shareMessage} ${shareUrl}`;
                          if (navigator.share) {
                            void navigator.share({ title: detailProduct.name, text, url: shareUrl });
                          } else {
                            void navigator.clipboard.writeText(shareUrl);
                            onCartMessage?.("Link copiado para compartilhar.");
                          }
                        }}
                      >
                        Compartilhar produto
                      </button>
                    </div>
                  ) : null}
                  <Link
                    href={
                      publicCatalog
                        ? `/catalog/r/${effectiveSlug}/product/${detailProduct.id}`
                        : `/reseller/catalog/${product.id}`
                    }
                    className="mt-4 block w-full rounded-lg border border-dashed border-zinc-300 py-2 text-center text-xs text-zinc-600 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-400 dark:hover:bg-zinc-900"
                    onClick={() => setDetailOpen(false)}
                  >
                    Abrir página completa
                  </Link>
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

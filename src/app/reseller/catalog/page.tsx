"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { CatalogProductCard } from "@/components/reseller/CatalogProductCard";
import { useResellerMobileChrome } from "@/components/reseller/ResellerMobileChromeContext";
import type { Product, ProductVariant } from "@/lib/types";

const filterControlClass =
  "mt-0.5 w-full min-w-0 rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100";

function buildQuery(name: string, size: string, color: string) {
  const params = new URLSearchParams();
  if (name.trim()) params.set("name", name.trim());
  if (size.trim()) params.set("size", size.trim());
  if (color.trim()) params.set("color", color.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function mapProductRow(row: {
  id: string;
  name: string;
  description?: string | null;
  basePrice?: number | null;
  imageUrl?: string | null;
  images?: string[];
  variants: Array<{
    id: string;
    size: string;
    color: string;
    stockQuantity: number;
    resellerPrice: unknown;
  }>;
}): Product {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    basePrice: row.basePrice ?? null,
    imageUrl: row.imageUrl,
    images: row.images,
    variants: row.variants.map(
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

function ResellerCatalogContent() {
  const { setCatalogNameSearchFocused } = useResellerMobileChrome();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterSizes, setFilterSizes] = useState<string[]>([]);
  const [filterColors, setFilterColors] = useState<string[]>([]);
  const [nameFilter, setNameFilter] = useState("");
  const [debouncedName, setDebouncedName] = useState("");
  const [sizeFilter, setSizeFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [resellerSlug, setResellerSlug] = useState("");
  const [shareMessage, setShareMessage] = useState(
    "Olá! Veja os produtos disponíveis no meu catálogo: {link}",
  );
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [cartToast, setCartToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedName(nameFilter), 300);
    return () => clearTimeout(t);
  }, [nameFilter]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch(`/api/products${buildQuery(debouncedName, sizeFilter, colorFilter)}`);
      if (!response.ok) {
        setProducts([]);
        setLoadError(
          response.status === 401 || response.status === 403
            ? "Faça login como revendedora para ver o catálogo."
            : "Erro ao carregar produtos",
        );
        return;
      }
      const data: unknown = await response.json();
      const list = Array.isArray(data) ? data : [];
      setProducts(list.map((row) => mapProductRow(row as Parameters<typeof mapProductRow>[0])));
    } catch {
      setProducts([]);
      setLoadError("Erro ao carregar produtos");
    } finally {
      setLoading(false);
    }
  }, [debouncedName, sizeFilter, colorFilter]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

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

  useEffect(() => {
    const run = async () => {
      try {
        const response = await fetch("/api/reseller/catalog/filter-options", { cache: "no-store" });
        const data = (await response.json()) as { sizes?: string[]; colors?: string[] };
        if (response.ok) {
          setFilterSizes(Array.isArray(data.sizes) ? data.sizes : []);
          setFilterColors(Array.isArray(data.colors) ? data.colors : []);
        }
      } catch {}
    };
    void run();
  }, []);

  useEffect(() => {
    if (sizeFilter && filterSizes.length > 0 && !filterSizes.includes(sizeFilter)) {
      setSizeFilter("");
    }
  }, [filterSizes, sizeFilter]);

  useEffect(() => {
    if (colorFilter && filterColors.length > 0 && !filterColors.includes(colorFilter)) {
      setColorFilter("");
    }
  }, [filterColors, colorFilter]);

  const visibleProducts = onlyAvailable
    ? products.filter((p) => p.variants.some((v) => v.stockQuantity > 0))
    : products;

  return (
    <div className="mx-auto w-full max-w-6xl p-4">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Catálogo</h1>
      </div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            className="h-3.5 w-3.5 rounded border-zinc-300 text-zinc-900 dark:border-zinc-600"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />
          Mostrar apenas disponíveis
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-xs font-medium dark:border-zinc-600"
            onClick={() => {
              if (!resellerSlug) return;
              const link = `${window.location.origin}/catalog/r/${resellerSlug}`;
              void navigator.clipboard.writeText(link);
              setShareToast("Link copiado.");
              setTimeout(() => setShareToast(null), 2200);
            }}
          >
            Copiar link
          </button>
          <button
            type="button"
            className="rounded-md border border-zinc-300 px-2 py-1.5 text-xs font-medium dark:border-zinc-600"
            onClick={() => {
              if (!resellerSlug) return;
              const link = `${window.location.origin}/catalog/r/${resellerSlug}`;
              const text = shareMessage.includes("{link}")
                ? shareMessage.replace("{link}", link)
                : `${shareMessage} ${link}`;
              if (navigator.share) {
                void navigator.share({ title: "Catálogo", text, url: link });
              } else {
                void navigator.clipboard.writeText(link);
                setShareToast("Link copiado para compartilhar.");
                setTimeout(() => setShareToast(null), 2200);
              }
            }}
          >
            Compartilhar catálogo
          </button>
        </div>
      </div>
      {shareToast ? <p className="mb-3 text-sm text-emerald-700">{shareToast}</p> : null}
      {cartToast ? (
        <p className="mb-3 text-sm text-emerald-700 dark:text-emerald-300" role="status">
          {cartToast}
        </p>
      ) : null}

      <div className="mb-4 grid grid-cols-3 gap-2 rounded-lg border border-zinc-200 bg-white p-2 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <div className="min-w-0">
          <label
            className="block truncate text-[10px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
            htmlFor="catalog-filter-name"
          >
            Nome
          </label>
          <input
            id="catalog-filter-name"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            className={filterControlClass}
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            onFocus={() => setCatalogNameSearchFocused(true)}
            onBlur={() => setCatalogNameSearchFocused(false)}
            placeholder="Buscar…"
          />
        </div>
        <div className="min-w-0">
          <label
            className="block truncate text-[10px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
            htmlFor="catalog-filter-size"
          >
            Tamanho
          </label>
          <select
            id="catalog-filter-size"
            className={filterControlClass}
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
          >
            <option value="">Todos</option>
            {filterSizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label
            className="block truncate text-[10px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400"
            htmlFor="catalog-filter-color"
          >
            Cor
          </label>
          <select
            id="catalog-filter-color"
            className={filterControlClass}
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value)}
          >
            <option value="">Todas</option>
            {filterColors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loadError && (
        <p className="mb-3 text-sm text-red-700 dark:text-red-400" role="alert">
          {loadError}
        </p>
      )}

      {loading && <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando produtos...</p>}

      {!loading && !loadError && visibleProducts.length === 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Nenhum produto disponível</p>
      )}

      {!loading && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
          {visibleProducts.map((product) => (
            <CatalogProductCard
              key={product.id}
              product={product}
              resellerSlug={resellerSlug}
              shareMessage={shareMessage}
              onCartMessage={(msg) => {
                setCartToast(msg);
                setTimeout(() => setCartToast(null), 2200);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ResellerCatalogPage() {
  return (
    <Suspense fallback={<p className="p-4 text-sm text-zinc-600">Carregando produtos...</p>}>
      <ResellerCatalogContent />
    </Suspense>
  );
}

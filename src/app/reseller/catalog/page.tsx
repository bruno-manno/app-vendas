"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { CatalogProductCard } from "@/components/reseller/CatalogProductCard";
import type { Product, ProductVariant } from "@/lib/types";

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
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [nameFilter, setNameFilter] = useState("");
  const [debouncedName, setDebouncedName] = useState("");
  const [sizeFilter, setSizeFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");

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

  return (
    <div className="mx-auto w-full max-w-6xl p-4">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Catálogo</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Toque em &quot;Ver produto&quot; para escolher cor, tamanho e adicionar ao carrinho.
        </p>
      </div>

      <div className="mb-4 grid gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-zinc-700">Nome do produto</label>
          <input
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            placeholder="Buscar por nome"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Tamanho</label>
          <input
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            placeholder="Ex.: P, M"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-700">Cor</label>
          <input
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value)}
            placeholder="Ex.: Azul"
          />
        </div>
      </div>

      {loadError && (
        <p className="mb-3 text-sm text-red-700 dark:text-red-400" role="alert">
          {loadError}
        </p>
      )}

      {loading && <p className="text-sm text-zinc-600 dark:text-zinc-400">Carregando produtos...</p>}

      {!loading && !loadError && products.length === 0 && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Nenhum produto disponível</p>
      )}

      {!loading && (
        <div className="grid gap-3 md:grid-cols-2">
          {products.map((product) => (
            <CatalogProductCard key={product.id} product={product} />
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

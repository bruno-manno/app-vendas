"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import type { AdminCatalogProduct, VariantDraft } from "@/components/admin/products/types";
import { parseVariantRows } from "@/components/admin/products/variant-utils";

export function useAdminProducts() {
  const [products, setProducts] = useState<AdminCatalogProduct[]>([]);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadProducts = useCallback(async () => {
    const response = await fetch("/api/admin/products");
    if (!response.ok) return;
    const data: unknown = await response.json();
    setProducts(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    startTransition(() => {
      void loadProducts();
    });
  }, [loadProducts]);

  const uploadProductImage = useCallback(
    async (productId: string, file: File) => {
      setMessage(null);
      const fd = new FormData();
      fd.append("file", file);
      fd.append("entityId", productId);
      const up = await fetch("/api/admin/upload-image", { method: "POST", body: fd });
      const upJson = (await up.json()) as { error?: string; imageUrl?: string };
      if (!up.ok) {
        setMessage({ type: "err", text: upJson.error ?? "Falha ao enviar a imagem." });
        return;
      }
      if (!upJson.imageUrl) return;

      const catalogRes = await fetch("/api/admin/products");
      if (!catalogRes.ok) {
        setMessage({ type: "err", text: "Não foi possível recarregar o catálogo." });
        return;
      }
      const catalog = (await catalogRes.json()) as AdminCatalogProduct[];
      const current = catalog.find((p) => p.id === productId);
      const existing = current?.images?.length
        ? [...current.images]
        : current?.imageUrl
          ? [current.imageUrl]
          : [];
      const nextImages = [...existing, upJson.imageUrl];

      const patch = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: nextImages }),
      });
      const patchJson = (await patch.json()) as { error?: string };
      if (!patch.ok) {
        setMessage({ type: "err", text: patchJson.error ?? "Falha ao salvar as fotos no produto." });
        return;
      }
      setMessage({ type: "ok", text: "Imagem adicionada." });
      await loadProducts();
    },
    [loadProducts],
  );

  const addVariantsToProduct = useCallback(
    async (productId: string, rows: VariantDraft[]) => {
      setMessage(null);
      const variants = parseVariantRows(rows);
      if (variants.length === 0) {
        setMessage({
          type: "err",
          text: "Preencha tamanho e cor nas variantes a adicionar.",
        });
        return;
      }
      const res = await fetch(`/api/admin/products/${productId}/variants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variants }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: json.error ?? "Não foi possível salvar as variantes." });
        return;
      }
      setMessage({ type: "ok", text: "Variantes atualizadas." });
      await loadProducts();
    },
    [loadProducts],
  );

  return {
    products,
    loadProducts,
    message,
    setMessage,
    uploadProductImage,
    addVariantsToProduct,
  };
}

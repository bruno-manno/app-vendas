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

      const patch = await fetch(`/api/admin/products/${productId}/images`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: upJson.imageUrl }),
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
        method: "PATCH",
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

  const updateProduct = useCallback(
    async (
      productId: string,
      payload: {
        name: string;
        description: string | null;
        basePrice: number | null;
        costPrice?: number | null;
        images?: string[];
      },
    ) => {
      setMessage(null);
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: json.error ?? "Não foi possível salvar o produto." });
        return;
      }
      setMessage({ type: "ok", text: "Produto atualizado." });
      await loadProducts();
    },
    [loadProducts],
  );

  const increaseVariantStock = useCallback(
    async (variantId: string, quantity: number) => {
      setMessage(null);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        setMessage({ type: "err", text: "Informe uma quantidade válida de peças." });
        return;
      }
      const res = await fetch(`/api/admin/variants/${variantId}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "increase", quantity }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: json.error ?? "Não foi possível atualizar o estoque." });
        return;
      }
      setMessage({ type: "ok", text: "Estoque atualizado." });
      await loadProducts();
    },
    [loadProducts],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      setMessage(null);
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setMessage({
          type: "err",
          text: json.message ?? json.error ?? "Não foi possível deletar o produto.",
        });
        return;
      }
      setMessage({ type: "ok", text: "Produto deletado." });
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
    updateProduct,
    increaseVariantStock,
    deleteProduct,
  };
}

"use client";

import { useState } from "react";
import type { AdminCatalogProduct, VariantDraft } from "@/components/admin/products/types";
import { VariantDraftEditor } from "@/components/admin/products/VariantDraftEditor";
import { emptyVariantRow } from "@/components/admin/products/variant-utils";

type Props = {
  product: AdminCatalogProduct;
  onImageUpload: (file: File) => void;
  onAddVariants: (rows: VariantDraft[]) => void;
};

export function AdminProductCard({ product, onImageUpload, onAddVariants }: Props) {
  const [extraRows, setExtraRows] = useState<VariantDraft[]>([emptyVariantRow()]);
  const gallery = product.images?.length
    ? product.images
    : product.imageUrl
      ? [product.imageUrl]
      : [];

  return (
    <article className="rounded border p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex flex-wrap gap-2">
          {gallery.length > 0 ? (
            gallery.map((url, i) => (
              <div key={`${url}-${i}`} className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt=""
                  className="h-24 w-24 shrink-0 rounded border object-cover"
                />
                <p className="mt-1 text-[10px] text-zinc-500">
                  {i === 0 ? "Principal" : `Imagem ${i + 1}`}
                </p>
              </div>
            ))
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded border border-dashed text-xs text-zinc-500">
              Sem foto
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{product.name}</h3>
          {product.description && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{product.description}</p>
          )}
          {product.basePrice != null && (
            <p className="mt-1 text-sm text-zinc-600">Preço base: R$ {Number(product.basePrice).toFixed(2)}</p>
          )}
          <p className="mt-2 text-sm text-zinc-500">
            {product.variants.length} variante(s)
          </p>
        </div>
      </div>

      <div className="mt-3">
        <label className="text-sm font-medium">Adicionar imagem</label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="mt-1 block text-sm"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImageUpload(f);
            e.target.value = "";
          }}
        />
      </div>

      <div className="mt-4 border-t pt-3">
        <p className="text-sm font-medium">Adicionar variantes</p>
        <div className="mt-2">
          <VariantDraftEditor
            rows={extraRows}
            onAddRow={() => setExtraRows((prev) => [...prev, emptyVariantRow()])}
            onRemoveRow={(index) =>
              setExtraRows((prev) => {
                if (prev.length <= 1) return prev;
                return prev.filter((_, i) => i !== index);
              })
            }
            onUpdateRow={(index, patch) =>
              setExtraRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)))
            }
            showRemoveColumn={false}
            addRowLabel="+ Linha"
            gridClassName="grid gap-2 rounded border p-2 sm:grid-cols-2 lg:grid-cols-4"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded bg-black px-3 py-1 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
            onClick={() => {
              onAddVariants(extraRows);
              setExtraRows([emptyVariantRow()]);
            }}
          >
            Salvar variantes
          </button>
        </div>
      </div>
    </article>
  );
}

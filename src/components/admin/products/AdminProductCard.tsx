"use client";

import { useMemo, useRef, useState } from "react";
import type { AdminCatalogProduct, VariantDraft } from "@/components/admin/products/types";
import {
  buildVariantRows,
  DEFAULT_COLOR_OPTIONS,
  DEFAULT_SIZE_OPTIONS,
} from "@/components/admin/products/variant-utils";

type Props = {
  product: AdminCatalogProduct;
  onImageUpload: (file: File) => void;
  onAddVariants: (rows: VariantDraft[]) => void;
  onSaveProduct: (payload: {
    name: string;
    description: string | null;
    basePrice: number | null;
    costPrice?: number | null;
    images?: string[];
  }) => void;
  onIncreaseStock: (variantId: string, quantity: number) => void;
  onDeleteProduct: () => void;
};

export function AdminProductCard({
  product,
  onImageUpload,
  onAddVariants,
  onSaveProduct,
  onIncreaseStock,
  onDeleteProduct,
}: Props) {
  const gallery = product.images?.length
    ? product.images
    : product.imageUrl
      ? [product.imageUrl]
      : [];
  const [showEdit, setShowEdit] = useState(false);
  const [showAddVariants, setShowAddVariants] = useState(false);
  const [showStock, setShowStock] = useState(false);
  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(product.description ?? "");
  const [basePrice, setBasePrice] = useState(
    product.basePrice != null ? String(product.basePrice) : "",
  );
  const [costPrice, setCostPrice] = useState(
    product.costPrice != null ? String(product.costPrice) : "",
  );
  const [imageOrder, setImageOrder] = useState<string[]>(gallery);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [customSize, setCustomSize] = useState("");
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedColorOption, setSelectedColorOption] = useState(DEFAULT_COLOR_OPTIONS[0]);
  const [customColor, setCustomColor] = useState("");
  const [variantStock, setVariantStock] = useState("");
  const [variantPrice, setVariantPrice] = useState("");
  const [stockDraft, setStockDraft] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sortedVariants = useMemo(
    () =>
      [...product.variants].sort(
        (a, b) => a.color.localeCompare(b.color, "pt-BR") || a.size.localeCompare(b.size, "pt-BR"),
      ),
    [product.variants],
  );
  const displayedImages = showEdit ? imageOrder : gallery;

  return (
    <article className="rounded-lg border p-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex flex-wrap gap-1.5">
          {displayedImages.length > 0 ? (
            <>
              {displayedImages.map((url, i) => (
                <div key={`${url}-${i}`} className="text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-16 w-16 shrink-0 rounded border object-cover" />
                  <p className="mt-1 text-[10px] text-zinc-500">{i === 0 ? "Principal" : `Imagem ${i + 1}`}</p>
                  {showEdit ? (
                    <div className="mt-1 flex items-center justify-center gap-1">
                      <button
                        type="button"
                        className="rounded border px-1.5 py-0.5 text-[10px] disabled:opacity-40"
                        disabled={i === 0}
                        onClick={() =>
                          setImageOrder((prev) => {
                            const next = [...prev];
                            [next[i - 1], next[i]] = [next[i], next[i - 1]];
                            return next;
                          })
                        }
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        className="rounded border px-1.5 py-0.5 text-[10px] disabled:opacity-40"
                        disabled={i === displayedImages.length - 1}
                        onClick={() =>
                          setImageOrder((prev) => {
                            const next = [...prev];
                            [next[i + 1], next[i]] = [next[i], next[i + 1]];
                            return next;
                          })
                        }
                      >
                        →
                      </button>
                      <button
                        type="button"
                        className="rounded border border-red-300 px-1.5 py-0.5 text-[10px] text-red-700"
                        onClick={() => setImageOrder((prev) => prev.filter((_, index) => index !== i))}
                      >
                        ×
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-dashed text-3xl font-light text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900"
                aria-label="Adicionar imagem"
                title="Adicionar imagem"
              >
                +
              </button>
            </>
          ) : (
            <>
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-dashed text-xs text-zinc-500">
                Sem foto
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-dashed text-3xl font-light text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900"
                aria-label="Adicionar imagem"
                title="Adicionar imagem"
              >
                +
              </button>
            </>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold">{product.name}</h3>
          {product.description && (
            <p className="text-xs text-zinc-600 dark:text-zinc-400">{product.description}</p>
          )}
          {product.basePrice != null && (
            <p className="mt-1 text-xs text-zinc-600">Preço base: R$ {Number(product.basePrice).toFixed(2)}</p>
          )}
          <p className="mt-1 text-xs text-zinc-500">{product.variants.length} variante(s)</p>
        </div>
      </div>

      <div className="mt-2 space-y-1.5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="inline-flex h-8 items-center justify-center rounded border px-2 py-1 text-xs font-medium"
            onClick={() => setShowEdit((prev) => !prev)}
          >
            {showEdit ? "Fechar edição" : "Editar produto"}
          </button>
          <button
            type="button"
            className="inline-flex h-8 items-center justify-center rounded border px-2 py-1 text-xs font-medium"
            onClick={() => setShowStock((prev) => !prev)}
          >
            {showStock ? "Fechar estoque" : "Atualizar estoque"}
          </button>
        </div>
        <div className="flex justify-center">
          <button
            type="button"
            className="inline-flex h-8 w-full max-w-xs items-center justify-center rounded border px-2 py-1 text-xs font-medium"
            onClick={() => setShowAddVariants((prev) => !prev)}
          >
            {showAddVariants ? "Fechar variantes" : "Adicionar variantes"}
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImageUpload(f);
          e.target.value = "";
        }}
      />

      {showEdit ? (
        <div className="mt-3 space-y-2 rounded border p-2.5">
          <p className="text-sm font-medium">Editar produto</p>
          <input className="w-full rounded border p-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" />
          <textarea className="w-full rounded border p-2 text-sm" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descrição" />
          <input className="w-full rounded border p-2 text-sm" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} placeholder="Preço base (opcional)" inputMode="decimal" />
          <input className="w-full rounded border p-2 text-sm" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} placeholder="Preço de custo (opcional)" inputMode="decimal" />
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            <button
              type="button"
              className="inline-flex h-8 items-center justify-center rounded bg-black px-2 py-1 text-xs text-white dark:bg-zinc-100 dark:text-zinc-900"
              onClick={() =>
                onSaveProduct({
                  name: name.trim(),
                  description: description.trim() ? description.trim() : null,
                  basePrice: basePrice.trim() ? Number(basePrice.replace(",", ".")) : null,
                  costPrice: costPrice.trim() ? Number(costPrice.replace(",", ".")) : null,
                  images: imageOrder,
                })
              }
            >
              Salvar produto
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center justify-center rounded border border-red-300 px-2 py-1 text-xs font-medium text-red-700"
              onClick={() => {
                const ok = window.confirm("Deseja realmente deletar este produto?");
                if (ok) onDeleteProduct();
              }}
            >
              Deletar produto
            </button>
          </div>
        </div>
      ) : null}

      {showStock ? (
        <div className="mt-3 rounded border p-2.5">
          <p className="mb-2 text-sm font-medium">Atualizar estoque (adicionar peças)</p>
          <div className="space-y-2">
            {sortedVariants.map((variant) => (
              <div key={variant.id} className="grid gap-1.5 rounded border p-2 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                <p className="text-xs">
                  {variant.color} / {variant.size} - atual: <span className="font-semibold">{variant.stockQuantity}</span>
                </p>
                <input
                  className="w-24 rounded border p-1.5 text-xs"
                  type="number"
                  min={1}
                  placeholder="Peças novas"
                  value={stockDraft[variant.id] ?? ""}
                  onChange={(e) => setStockDraft((prev) => ({ ...prev, [variant.id]: e.target.value }))}
                />
                <button
                  type="button"
                  className="rounded bg-black px-2 py-1 text-xs text-white dark:bg-zinc-100 dark:text-zinc-900"
                  onClick={() => {
                    const qty = Number.parseInt(stockDraft[variant.id] ?? "", 10);
                    onIncreaseStock(variant.id, qty);
                    setStockDraft((prev) => ({ ...prev, [variant.id]: "" }));
                  }}
                >
                  Atualizar estoque
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {showAddVariants ? (
        <div className="mt-4 border-t pt-3">
          <p className="text-sm font-medium">Adicionar variantes</p>
          <div className="mt-2 space-y-3 rounded border p-3">
            <div>
              <p className="mb-1 text-xs font-medium text-zinc-600">Tamanhos</p>
              <div className="flex flex-wrap gap-2">
                {DEFAULT_SIZE_OPTIONS.map((size) => {
                  const checked = selectedSizes.includes(size);
                  return (
                    <label key={size} className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setSelectedSizes((prev) =>
                            e.target.checked ? [...prev, size] : prev.filter((s) => s !== size),
                          )
                        }
                      />
                      {size}
                    </label>
                  );
                })}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  className="w-full rounded border p-2 text-sm"
                  value={customSize}
                  onChange={(e) => setCustomSize(e.target.value)}
                  placeholder="Adicionar tamanho"
                />
                <button
                  type="button"
                  className="rounded border px-3 text-sm"
                  onClick={() => {
                    const s = customSize.trim();
                    if (!s) return;
                    setSelectedSizes((prev) => (prev.includes(s) ? prev : [...prev, s]));
                    setCustomSize("");
                  }}
                >
                  Adicionar opção
                </button>
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs font-medium text-zinc-600">Cores</p>
              <div className="flex flex-wrap gap-2">
                {selectedColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className="rounded border px-2 py-1 text-xs"
                    onClick={() => setSelectedColors((prev) => prev.filter((c) => c !== color))}
                  >
                    {color} ×
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <select
                  className="w-full rounded border p-2 text-sm"
                  value={selectedColorOption}
                  onChange={(e) => setSelectedColorOption(e.target.value)}
                >
                  {DEFAULT_COLOR_OPTIONS.map((color) => (
                    <option key={color} value={color}>
                      {color}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="rounded border px-3 text-sm"
                  onClick={() =>
                    setSelectedColors((prev) =>
                      prev.includes(selectedColorOption) ? prev : [...prev, selectedColorOption],
                    )
                  }
                >
                  Adicionar opção
                </button>
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  className="w-full rounded border p-2 text-sm"
                  value={customColor}
                  onChange={(e) => setCustomColor(e.target.value)}
                  placeholder="Adicionar cor personalizada"
                />
                <button
                  type="button"
                  className="rounded border px-3 text-sm"
                  onClick={() => {
                    const c = customColor.trim();
                    if (!c) return;
                    setSelectedColors((prev) => (prev.includes(c) ? prev : [...prev, c]));
                    setCustomColor("");
                  }}
                >
                  Adicionar opção
                </button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                className="w-full rounded border p-2 text-sm"
                type="number"
                min={0}
                placeholder="Estoque inicial"
                value={variantStock}
                onChange={(e) => setVariantStock(e.target.value)}
              />
              <input
                className="w-full rounded border p-2 text-sm"
                type="number"
                min={0}
                step="0.01"
                placeholder="Preço revendedora"
                value={variantPrice}
                onChange={(e) => setVariantPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded bg-black px-3 py-1 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
              onClick={() => {
                const rows: VariantDraft[] = buildVariantRows(
                  selectedSizes,
                  selectedColors,
                  variantStock,
                  variantPrice,
                );
                onAddVariants(rows);
                setSelectedSizes([]);
                setSelectedColors([]);
                setVariantStock("");
                setVariantPrice("");
              }}
            >
              Salvar variantes
            </button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

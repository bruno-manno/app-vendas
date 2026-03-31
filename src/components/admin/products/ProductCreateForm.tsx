"use client";

import { useState } from "react";
import { buildVariantRows, DEFAULT_COLOR_OPTIONS, DEFAULT_SIZE_OPTIONS, parseVariantRows } from "@/components/admin/products/variant-utils";

type Props = {
  onMessage: (message: { type: "ok" | "err"; text: string } | null) => void;
  onCreated: () => Promise<void>;
};

export function ProductCreateForm({ onMessage, onCreated }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [customSize, setCustomSize] = useState("");
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedColorOption, setSelectedColorOption] = useState(DEFAULT_COLOR_OPTIONS[0]);
  const [customColor, setCustomColor] = useState("");
  const [variantStock, setVariantStock] = useState("");
  const [variantPrice, setVariantPrice] = useState("");
  const [saving, setSaving] = useState(false);

  function revokePreviews(urls: string[]) {
    for (const u of urls) {
      if (u.startsWith("blob:")) URL.revokeObjectURL(u);
    }
  }

  function onImageFilesChange(files: FileList | null) {
    if (!files?.length) return;
    const added = Array.from(files);
    setImageFiles((prev) => [...prev, ...added]);
    setImagePreviews((prev) => [...prev, ...added.map((f) => URL.createObjectURL(f))]);
  }

  function removeImageAt(index: number) {
    setImagePreviews((prev) => {
      const u = prev[index];
      if (u?.startsWith("blob:")) URL.revokeObjectURL(u);
      return prev.filter((_, i) => i !== index);
    });
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function onCreateProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onMessage(null);
    setSaving(true);

    try {
      const variantRows = buildVariantRows(selectedSizes, selectedColors, variantStock, variantPrice);
      const variants = parseVariantRows(variantRows);
      if (variants.length === 0) {
        onMessage({
          type: "err",
          text: "Preencha tamanho e cor em pelo menos uma variante.",
        });
        return;
      }
      if (imageFiles.length === 0) {
        onMessage({ type: "err", text: "Envie pelo menos uma imagem." });
        return;
      }

      const imageUrls: string[] = [];
      for (let i = 0; i < imageFiles.length; i += 1) {
        const file = imageFiles[i];
        const fd = new FormData();
        fd.append("file", file);
        fd.append("entityId", name || "novo-produto");
        const up = await fetch("/api/admin/upload-image", { method: "POST", body: fd });
        const upJson = (await up.json()) as { error?: string; imageUrl?: string };
        if (!up.ok) {
          onMessage({
            type: "err",
            text: upJson.error ?? "Falha ao enviar a imagem.",
          });
          return;
        }
        if (upJson.imageUrl) imageUrls.push(upJson.imageUrl);
      }

      const basePriceNum =
        basePrice.trim() === "" ? null : Number.parseFloat(basePrice.replace(",", "."));
      const costPriceNum =
        costPrice.trim() === "" ? null : Number.parseFloat(costPrice.replace(",", "."));

      const createRes = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || undefined,
          basePrice: basePriceNum,
          costPrice: costPriceNum,
          images: imageUrls,
          variants,
        }),
      });
      const createJson = (await createRes.json()) as { error?: string; id?: string };

      if (!createRes.ok) {
        onMessage({
          type: "err",
          text: createJson.error ?? "Não foi possível criar o produto.",
        });
        return;
      }

      setName("");
      setDescription("");
      setBasePrice("");
      setCostPrice("");
      setImageFiles([]);
      revokePreviews(imagePreviews);
      setImagePreviews([]);
      setSelectedSizes([]);
      setSelectedColors([]);
      setVariantStock("");
      setVariantPrice("");
      onMessage({ type: "ok", text: "Produto criado com variantes." });
      await onCreated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="mb-8 space-y-3 rounded border p-4" onSubmit={onCreateProduct}>
      <h2 className="font-medium">Novo produto</h2>
      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Nome</label>
        <input
          className="w-full rounded border p-2"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nome do produto"
          required
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Preço de custo (opcional)
        </label>
        <input
          className="w-full rounded border p-2"
          value={costPrice}
          onChange={(e) => setCostPrice(e.target.value)}
          placeholder="Preço de custo"
          inputMode="decimal"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Descrição (opcional)
        </label>
        <textarea
          className="w-full rounded border p-2"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Descrição"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Preço base (opcional)
        </label>
        <input
          className="w-full rounded border p-2"
          value={basePrice}
          onChange={(e) => setBasePrice(e.target.value)}
          placeholder="Preço"
          inputMode="decimal"
        />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">Imagens do produto</p>
        <p className="mb-2 text-xs text-zinc-500">A primeira imagem é a capa. Mínimo 1 imagem.</p>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="text-sm"
          onChange={(e) => onImageFilesChange(e.target.files)}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {imagePreviews.map((src, i) => (
            <div key={`${src}-${i}`} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-20 w-20 rounded border object-cover" />
              <button
                type="button"
                className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 text-xs text-white"
                onClick={() => removeImageAt(i)}
              >
                ×
              </button>
              <p className="mt-1 text-center text-[10px] text-zinc-500">
                {i === 0 ? "Principal" : `Imagem ${i + 1}`}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">Variantes</p>
        <div className="space-y-3 rounded border p-3">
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
      </div>

      <button
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        type="submit"
        disabled={saving}
      >
        {saving ? "Salvando…" : "Salvar produto"}
      </button>
    </form>
  );
}

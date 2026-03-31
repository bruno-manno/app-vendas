"use client";

import { useState } from "react";
import type { VariantDraft } from "@/components/admin/products/types";
import { VariantDraftEditor } from "@/components/admin/products/VariantDraftEditor";
import { emptyVariantRow, parseVariantRows } from "@/components/admin/products/variant-utils";

type Props = {
  onMessage: (message: { type: "ok" | "err"; text: string } | null) => void;
  onCreated: () => Promise<void>;
};

export function ProductCreateForm({ onMessage, onCreated }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [variantRows, setVariantRows] = useState<VariantDraft[]>([emptyVariantRow()]);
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

      const createRes = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || undefined,
          basePrice: basePriceNum,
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
      setImageFiles([]);
      revokePreviews(imagePreviews);
      setImagePreviews([]);
      setVariantRows([emptyVariantRow()]);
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
        <VariantDraftEditor
          rows={variantRows}
          onAddRow={() => setVariantRows((prev) => [...prev, emptyVariantRow()])}
          onRemoveRow={(index) =>
            setVariantRows((prev) => {
              if (prev.length <= 1) return prev;
              return prev.filter((_, i) => i !== index);
            })
          }
          onUpdateRow={(index, patch) =>
            setVariantRows((prev) =>
              prev.map((r, i) => (i === index ? { ...r, ...patch } : r)),
            )
          }
        />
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

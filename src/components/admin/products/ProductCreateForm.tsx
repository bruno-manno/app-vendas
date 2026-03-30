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
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [variantRows, setVariantRows] = useState<VariantDraft[]>([emptyVariantRow()]);
  const [saving, setSaving] = useState(false);

  function onImageFileChange(file: File | null) {
    setImageFile(file);
    setImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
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
      if (variants.some((v) => Number.isNaN(v.stockQuantity) || v.stockQuantity < 0)) {
        onMessage({ type: "err", text: "Estoque inválido nas variantes." });
        return;
      }
      if (variants.some((v) => Number.isNaN(v.resellerPrice) || v.resellerPrice < 0)) {
        onMessage({ type: "err", text: "Preço revendedora inválido nas variantes." });
        return;
      }

      let imageUrl: string | undefined;
      if (imageFile) {
        const fd = new FormData();
        fd.append("file", imageFile);
        fd.append("entityId", name);
        const up = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const upJson = (await up.json()) as { error?: string; imageUrl?: string };
        if (!up.ok) {
          onMessage({
            type: "err",
            text: upJson.error ?? "Falha ao enviar a imagem.",
          });
          return;
        }
        if (upJson.imageUrl) imageUrl = upJson.imageUrl;
      }

      const createRes = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: description || undefined,
          imageUrl,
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
      setImageFile(null);
      onImageFileChange(null);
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
      <input
        className="w-full rounded border p-2"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Nome do produto"
        required
      />
      <textarea
        className="w-full rounded border p-2"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="Descrição"
      />

      <div>
        <p className="mb-1 text-sm font-medium">Foto do produto</p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="text-sm"
          onChange={(e) => onImageFileChange(e.target.files?.[0] ?? null)}
        />
        {imagePreview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imagePreview}
            alt=""
            className="mt-2 h-32 w-32 rounded border object-cover"
          />
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Variantes (tamanho, cor, estoque, preço revendedora)</p>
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
        className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
        type="submit"
        disabled={saving}
      >
        {saving ? "Salvando…" : "Criar produto com variantes"}
      </button>
    </form>
  );
}

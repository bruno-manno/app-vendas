"use client";

import { useEffect, useState } from "react";

type ProductVariant = {
  id: string;
  size: string;
  color: string;
  stockQuantity: number;
  resellerPrice: unknown;
};

type Product = {
  id: string;
  name: string;
  description: string | null;
  imageUrl?: string | null;
  variants: ProductVariant[];
};

type VariantDraft = {
  size: string;
  color: string;
  stockQuantity: string;
  resellerPrice: string;
};

const emptyVariantRow = (): VariantDraft => ({
  size: "",
  color: "",
  stockQuantity: "0",
  resellerPrice: "0",
});

function parseVariantRows(rows: VariantDraft[]) {
  return rows
    .map((row) => ({
      size: row.size.trim(),
      color: row.color.trim(),
      stockQuantity: Number.parseInt(row.stockQuantity, 10),
      resellerPrice: Number.parseFloat(String(row.resellerPrice).replace(",", ".")),
    }))
    .filter((row) => row.size.length > 0 && row.color.length > 0);
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [variantRows, setVariantRows] = useState<VariantDraft[]>([emptyVariantRow()]);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadProducts() {
    const response = await fetch("/api/products");
    if (!response.ok) return;
    const data: unknown = await response.json();
    setProducts(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  function addVariantRow() {
    setVariantRows((prev) => [...prev, emptyVariantRow()]);
  }

  function removeVariantRow(index: number) {
    setVariantRows((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }

  function updateVariantRow(index: number, row: Partial<VariantDraft>) {
    setVariantRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, ...row } : r)),
    );
  }

  function onImageFileChange(file: File | null) {
    setImageFile(file);
    setImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  }

  async function onCreateProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setSaving(true);

    try {
      const variants = parseVariantRows(variantRows);
      if (variants.length === 0) {
        setMessage({
          type: "err",
          text: "Preencha tamanho e cor em pelo menos uma variante.",
        });
        return;
      }
      if (variants.some((v) => Number.isNaN(v.stockQuantity) || v.stockQuantity < 0)) {
        setMessage({ type: "err", text: "Estoque inválido nas variantes." });
        return;
      }
      if (variants.some((v) => Number.isNaN(v.resellerPrice) || v.resellerPrice < 0)) {
        setMessage({ type: "err", text: "Preço revendedora inválido nas variantes." });
        return;
      }

      let imageUrl: string | undefined;
      if (imageFile) {
        const fd = new FormData();
        fd.append("file", imageFile);
        const up = await fetch("/api/admin/upload", { method: "POST", body: fd });
        const upJson = (await up.json()) as { error?: string; imageUrl?: string };
        if (!up.ok) {
          setMessage({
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
        setMessage({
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
      setMessage({ type: "ok", text: "Produto criado com variantes." });
      await loadProducts();
    } finally {
      setSaving(false);
    }
  }

  async function uploadProductImage(productId: string, file: File) {
    setMessage(null);
    const fd = new FormData();
    fd.append("file", file);
    const up = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const upJson = (await up.json()) as { error?: string; imageUrl?: string };
    if (!up.ok) {
      setMessage({ type: "err", text: upJson.error ?? "Falha ao enviar a imagem." });
      return;
    }
    if (!upJson.imageUrl) return;
    const patch = await fetch(`/api/admin/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl: upJson.imageUrl }),
    });
    const patchJson = (await patch.json()) as { error?: string };
    if (!patch.ok) {
      setMessage({ type: "err", text: patchJson.error ?? "Falha ao salvar a foto no produto." });
      return;
    }
    setMessage({ type: "ok", text: "Foto atualizada." });
    await loadProducts();
  }

  async function addVariantsToProduct(productId: string, rows: VariantDraft[]) {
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
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Produtos</h1>
        <div className="flex gap-3 text-sm">
          <a className="underline" href="/admin/orders">
            Pedidos
          </a>
          <a className="underline" href="/admin/balances">
            Saldos
          </a>
        </div>
      </div>

      {message && (
        <p
          className={`mb-3 text-sm ${message.type === "ok" ? "text-emerald-600" : "text-red-600"}`}
          role="status"
        >
          {message.text}
        </p>
      )}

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
          <div className="space-y-2">
            {variantRows.map((row, index) => (
              <div
                key={index}
                className="grid gap-2 rounded border p-2 sm:grid-cols-2 lg:grid-cols-5"
              >
                <input
                  className="rounded border p-2 text-sm"
                  placeholder="Tamanho"
                  value={row.size}
                  onChange={(e) => updateVariantRow(index, { size: e.target.value })}
                />
                <input
                  className="rounded border p-2 text-sm"
                  placeholder="Cor"
                  value={row.color}
                  onChange={(e) => updateVariantRow(index, { color: e.target.value })}
                />
                <input
                  className="rounded border p-2 text-sm"
                  placeholder="Estoque"
                  type="number"
                  min={0}
                  value={row.stockQuantity}
                  onChange={(e) =>
                    updateVariantRow(index, { stockQuantity: e.target.value })
                  }
                />
                <input
                  className="rounded border p-2 text-sm"
                  placeholder="Preço (R$)"
                  type="number"
                  min={0}
                  step="0.01"
                  value={row.resellerPrice}
                  onChange={(e) =>
                    updateVariantRow(index, { resellerPrice: e.target.value })
                  }
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="rounded border px-2 py-1 text-xs"
                    onClick={() => removeVariantRow(index)}
                    disabled={variantRows.length <= 1}
                  >
                    Remover
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="mt-2 rounded border px-3 py-1 text-sm"
            onClick={addVariantRow}
          >
            + Adicionar variante
          </button>
        </div>

        <button
          className="rounded bg-black px-3 py-2 text-white disabled:opacity-50"
          type="submit"
          disabled={saving}
        >
          {saving ? "Salvando…" : "Criar produto com variantes"}
        </button>
      </form>

      <div className="space-y-4">
        <h2 className="text-lg font-medium">Produtos cadastrados</h2>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onImageUpload={(file) => void uploadProductImage(product.id, file)}
            onAddVariants={(rows) => void addVariantsToProduct(product.id, rows)}
          />
        ))}
      </div>
    </div>
  );
}

function ProductCard({
  product,
  onImageUpload,
  onAddVariants,
}: {
  product: Product;
  onImageUpload: (file: File) => void;
  onAddVariants: (rows: VariantDraft[]) => void;
}) {
  const [extraRows, setExtraRows] = useState<VariantDraft[]>([emptyVariantRow()]);

  return (
    <article className="rounded border p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt=""
            className="h-24 w-24 shrink-0 rounded border object-cover"
          />
        ) : (
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded border border-dashed text-xs text-zinc-500">
            Sem foto
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{product.name}</h3>
          {product.description && (
            <p className="text-sm text-zinc-600">{product.description}</p>
          )}
          <p className="mt-2 text-sm text-zinc-500">
            {product.variants.length} variante(s)
          </p>
        </div>
      </div>

      <div className="mt-3">
        <label className="text-sm font-medium">Nova foto</label>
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
        <p className="text-sm font-medium">Adicionar mais variantes a este produto</p>
        <div className="mt-2 space-y-2">
          {extraRows.map((row, index) => (
            <div
              key={index}
              className="grid gap-2 rounded border p-2 sm:grid-cols-2 lg:grid-cols-4"
            >
              <input
                className="rounded border p-2 text-sm"
                placeholder="Tamanho"
                value={row.size}
                onChange={(e) =>
                  setExtraRows((prev) =>
                    prev.map((r, i) => (i === index ? { ...r, size: e.target.value } : r)),
                  )
                }
              />
              <input
                className="rounded border p-2 text-sm"
                placeholder="Cor"
                value={row.color}
                onChange={(e) =>
                  setExtraRows((prev) =>
                    prev.map((r, i) => (i === index ? { ...r, color: e.target.value } : r)),
                  )
                }
              />
              <input
                className="rounded border p-2 text-sm"
                placeholder="Estoque"
                type="number"
                min={0}
                value={row.stockQuantity}
                onChange={(e) =>
                  setExtraRows((prev) =>
                    prev.map((r, i) =>
                      i === index ? { ...r, stockQuantity: e.target.value } : r,
                    ),
                  )
                }
              />
              <input
                className="rounded border p-2 text-sm"
                placeholder="Preço (R$)"
                type="number"
                min={0}
                step="0.01"
                value={row.resellerPrice}
                onChange={(e) =>
                  setExtraRows((prev) =>
                    prev.map((r, i) =>
                      i === index ? { ...r, resellerPrice: e.target.value } : r,
                    ),
                  )
                }
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded border px-2 py-1 text-xs"
            onClick={() => setExtraRows((prev) => [...prev, emptyVariantRow()])}
          >
            + Linha
          </button>
          <button
            type="button"
            className="rounded bg-black px-3 py-1 text-sm text-white"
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

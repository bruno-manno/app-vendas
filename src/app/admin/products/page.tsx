"use client";

import { useEffect, useState } from "react";

type Product = {
  id: string;
  name: string;
  description: string | null;
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function loadProducts() {
    const response = await fetch("/api/products");
    if (!response.ok) return;
    const data: unknown = await response.json();
    setProducts(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    void loadProducts();
  }, []);

  async function createProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    setName("");
    setDescription("");
    await loadProducts();
  }

  async function seedDefaultVariants(productId: string) {
    await fetch(`/api/admin/products/${productId}/variants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variants: [
          { size: "P", color: "Azul", stockQuantity: 0, resellerPrice: 79.9 },
          { size: "M", color: "Azul", stockQuantity: 0, resellerPrice: 79.9 },
        ],
      }),
    });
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

      <form className="mb-5 space-y-2 rounded border p-3" onSubmit={createProduct}>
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
        <button className="rounded bg-black px-3 py-2 text-white" type="submit">
          Salvar produto
        </button>
      </form>

      <div className="space-y-2">
        {products.map((product) => (
          <article key={product.id} className="rounded border p-3">
            <h3 className="font-semibold">{product.name}</h3>
            {product.description && <p className="text-sm text-zinc-600">{product.description}</p>}
            <button
              className="mt-2 rounded border px-3 py-1 text-sm"
              type="button"
              onClick={() => void seedDefaultVariants(product.id)}
            >
              Criar variantes padrão (P/M, Azul)
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { CartDrawer } from "@/components/CartDrawer";
import type { CartItem, Product } from "@/lib/types";

function buildQuery(name: string, size: string, color: string) {
  const params = new URLSearchParams();
  if (name.trim()) params.set("name", name.trim());
  if (size.trim()) params.set("size", size.trim());
  if (color.trim()) params.set("color", color.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export default function ResellerCatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [message, setMessage] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [debouncedName, setDebouncedName] = useState("");
  const [sizeFilter, setSizeFilter] = useState("");
  const [colorFilter, setColorFilter] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedName(nameFilter), 300);
    return () => clearTimeout(t);
  }, [nameFilter]);

  const loadProducts = useCallback(async () => {
    const response = await fetch(`/api/products${buildQuery(debouncedName, sizeFilter, colorFilter)}`);
    if (!response.ok) {
      setMessage("Não foi possível carregar o catálogo. Faça login novamente.");
      return;
    }
    const data: unknown = await response.json();
    setProducts(Array.isArray(data) ? data : []);
  }, [debouncedName, sizeFilter, colorFilter]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function addToCart(item: CartItem) {
    setCart((prev) => {
      const index = prev.findIndex((entry) => entry.variantId === item.variantId);
      if (index === -1) return [...prev, item];
      const next = [...prev];
      next[index] = { ...next[index], quantity: next[index].quantity + item.quantity };
      return next;
    });
  }

  async function checkout() {
    const response = await fetch("/api/reseller/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: cart.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
      }),
    });

    if (!response.ok) {
      const data = await response.json();
      setMessage(data.error ?? "Não foi possível finalizar o pedido.");
      return;
    }

    setCart([]);
    setMessage("Pedido criado com sucesso.");
    await loadProducts();
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-4 p-4 md:grid-cols-[2fr_1fr]">
      <main>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-semibold">Catálogo</h1>
          <div className="flex flex-wrap gap-3 text-sm">
            <a className="underline" href="/reseller/orders">
              Pedidos
            </a>
            <a className="underline" href="/reseller/balance">
              Saldo
            </a>
            <a className="underline" href="/login">
              Entrar
            </a>
          </div>
        </div>

        <div className="mb-4 grid gap-2 rounded border p-3 md:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700">Nome do produto</label>
            <input
              className="mt-1 w-full rounded border p-2 text-sm"
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              placeholder="Buscar por nome"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700">Tamanho</label>
            <input
              className="mt-1 w-full rounded border p-2 text-sm"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              placeholder="Ex.: P, M"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700">Cor</label>
            <input
              className="mt-1 w-full rounded border p-2 text-sm"
              value={colorFilter}
              onChange={(e) => setColorFilter(e.target.value)}
              placeholder="Ex.: Azul"
            />
          </div>
        </div>

        {message && <p className="mb-3 text-sm text-emerald-800">{message}</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
          ))}
        </div>
      </main>
      <CartDrawer items={cart} onCheckout={checkout} onClear={() => setCart([])} />
    </div>
  );
}

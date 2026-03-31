"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { CartDrawer } from "@/components/CartDrawer";
import type { Product, ResellerCartItem } from "@/lib/types";

function buildQuery(name: string, size: string, color: string) {
  const params = new URLSearchParams();
  if (name.trim()) params.set("name", name.trim());
  if (size.trim()) params.set("size", size.trim());
  if (color.trim()) params.set("color", color.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

function ResellerCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<ResellerCartItem[]>([]);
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
    const timer = setTimeout(() => {
      void loadProducts();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  useEffect(() => {
    const checkout = searchParams.get("checkout");
    if (!checkout) return;
    const t = setTimeout(() => {
      if (checkout === "success") {
        setMessage("Pagamento confirmado. Obrigada pela compra.");
        setCart([]);
        void loadProducts();
        router.replace("/reseller/catalog", { scroll: false });
      } else if (checkout === "cancelled") {
        setMessage("Pagamento cancelado.");
        router.replace("/reseller/catalog", { scroll: false });
      }
    }, 0);
    return () => clearTimeout(t);
  }, [searchParams, router, loadProducts]);

  function addToCart(item: ResellerCartItem) {
    setCart((prev) => {
      const index = prev.findIndex((entry) => entry.variantId === item.variantId);
      if (index === -1) return [...prev, item];
      const next = [...prev];
      next[index] = { ...next[index], quantity: next[index].quantity + item.quantity };
      return next;
    });
  }

  async function checkout() {
    setMessage("");
    const idempotencyKey = crypto.randomUUID();
    const response = await fetch("/api/reseller/checkout-session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        items: cart.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
        idempotencyKey,
      }),
    });

    const data = (await response.json()) as { error?: string; message?: string; url?: string };

    if (!response.ok) {
      setMessage(
        typeof data.message === "string"
          ? data.message
          : typeof data.error === "string"
            ? data.error
            : "Não foi possível iniciar o pagamento.",
      );
      return;
    }

    if (data.url) {
      window.location.href = data.url;
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-4 p-4 md:grid-cols-[2fr_1fr]">
      <main>
        <div className="mb-4">
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Catálogo</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Selecione tamanho e cor e adicione ao carrinho. O pagamento é feito com cartão (Stripe).
          </p>
        </div>

        <div className="mb-4 grid gap-2 rounded-xl border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700">Nome do produto</label>
            <input
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
              placeholder="Buscar por nome"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700">Tamanho</label>
            <input
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              placeholder="Ex.: P, M"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700">Cor</label>
            <input
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white p-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              value={colorFilter}
              onChange={(e) => setColorFilter(e.target.value)}
              placeholder="Ex.: Azul"
            />
          </div>
        </div>

        {message && <p className="mb-3 text-sm text-emerald-800 dark:text-emerald-300">{message}</p>}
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

export default function ResellerCatalogPage() {
  return (
    <Suspense fallback={<p className="p-4 text-sm text-zinc-600">Carregando catálogo…</p>}>
      <ResellerCatalogContent />
    </Suspense>
  );
}

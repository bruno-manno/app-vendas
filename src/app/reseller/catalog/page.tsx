"use client";

import { useEffect, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { CartDrawer } from "@/components/CartDrawer";
import type { CartItem, Product } from "@/lib/types";

export default function ResellerCatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [message, setMessage] = useState("");

  async function loadProducts() {
    const response = await fetch("/api/products");
    if (!response.ok) return;
    const data = await response.json();
    setProducts(data);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadProducts();
  }, []);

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
      setMessage(data.error ?? "Checkout failed.");
      return;
    }

    setCart([]);
    setMessage("Order created successfully.");
    await loadProducts();
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-4 p-4 md:grid-cols-[2fr_1fr]">
      <main>
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold">Catalog</h1>
          <div className="space-x-3 text-sm">
            <a href="/reseller/orders">Orders</a>
            <a href="/reseller/balance">Balance</a>
            <a href="/login">Login</a>
          </div>
        </div>
        {message && <p className="mb-3 text-sm text-emerald-700">{message}</p>}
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

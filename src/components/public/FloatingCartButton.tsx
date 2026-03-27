"use client";

import { useEffect, useMemo, useState } from "react";
import { buildWhatsappCheckoutLink, getCart, getCartUpdatedEventName, type CartItem } from "@/lib/cart/cart";
import { openExternalUrl } from "@/lib/mobile/client";

type Props = {
  whatsappNumber: string;
};

export function FloatingCartButton({ whatsappNumber }: Props) {
  const [cart, setCart] = useState<CartItem[]>(() => getCart());
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    const onUpdate = () => setCart(getCart());
    const updatedEvent = getCartUpdatedEventName();
    window.addEventListener(updatedEvent, onUpdate);
    window.addEventListener("storage", onUpdate);

    return () => {
      window.removeEventListener(updatedEvent, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, []);

  const itemCount = useMemo(() => cart.reduce((total, item) => total + item.quantity, 0), [cart]);
  const hasItems = itemCount > 0;

  const checkoutLink = useMemo(() => {
    if (!hasItems) return "";
    return buildWhatsappCheckoutLink(whatsappNumber, cart, origin);
  }, [cart, hasItems, origin, whatsappNumber]);

  if (!whatsappNumber) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {hasItems ? (
        <button
          type="button"
          onClick={() => void openExternalUrl(checkoutLink)}
          className="pointer-events-auto inline-flex min-h-12 items-center justify-center rounded-full bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-700 active:scale-[0.98]"
        >
          🛒 {itemCount} {itemCount === 1 ? "item" : "itens"}
        </button>
      ) : (
        <button
          type="button"
          disabled
          className="pointer-events-auto inline-flex min-h-12 items-center justify-center rounded-full bg-zinc-300 px-5 py-3 text-sm font-semibold text-zinc-700 shadow-lg dark:bg-zinc-800 dark:text-zinc-300"
        >
          🛒 Enviar pedido
        </button>
      )}
    </div>
  );
}

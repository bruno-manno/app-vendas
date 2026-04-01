"use client";

import { useEffect, useState } from "react";
import type { ResellerCartItem } from "@/lib/types";
import { loadResellerCart, RESELLER_CART_CHANGED_EVENT } from "@/lib/resellerCartStorage";

export type ResellerCartSummary = {
  items: ResellerCartItem[];
  lineCount: number;
  unitCount: number;
  subtotal: number;
};

function compute(items: ResellerCartItem[]): ResellerCartSummary {
  const lineCount = items.length;
  const unitCount = items.reduce((s, l) => s + l.quantity, 0);
  const subtotal = items.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  return { items, lineCount, unitCount, subtotal };
}

/** Resumo vazio: mesmo no SSR e no 1º paint do cliente (evita hydration mismatch com localStorage). */
const EMPTY: ResellerCartSummary = {
  items: [],
  lineCount: 0,
  unitCount: 0,
  subtotal: 0,
};

export function useResellerCartSummary(): ResellerCartSummary {
  const [state, setState] = useState<ResellerCartSummary>(EMPTY);

  useEffect(() => {
    const sync = () => {
      setState(compute(loadResellerCart()));
    };
    sync();
    window.addEventListener(RESELLER_CART_CHANGED_EVENT, sync);
    return () => window.removeEventListener(RESELLER_CART_CHANGED_EVENT, sync);
  }, []);

  return state;
}

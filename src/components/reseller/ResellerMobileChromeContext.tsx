"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type Ctx = {
  catalogNameSearchFocused: boolean;
  setCatalogNameSearchFocused: (v: boolean) => void;
};

const ResellerMobileChromeContext = createContext<Ctx | null>(null);

export function ResellerMobileChromeProvider({ children }: { children: ReactNode }) {
  const [catalogNameSearchFocused, setCatalogNameSearchFocused] = useState(false);
  const value = useMemo(
    () => ({ catalogNameSearchFocused, setCatalogNameSearchFocused }),
    [catalogNameSearchFocused],
  );
  return (
    <ResellerMobileChromeContext.Provider value={value}>{children}</ResellerMobileChromeContext.Provider>
  );
}

export function useResellerMobileChrome() {
  const ctx = useContext(ResellerMobileChromeContext);
  if (!ctx) {
    throw new Error("useResellerMobileChrome must be used within ResellerMobileChromeProvider");
  }
  return ctx;
}

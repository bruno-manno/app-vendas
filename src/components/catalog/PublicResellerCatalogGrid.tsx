"use client";

import { useState } from "react";
import { CatalogProductCard } from "@/components/reseller/CatalogProductCard";
import type { Product } from "@/lib/types";

type Props = {
  resellerSlug: string;
  shareMessage: string;
  products: Product[];
};

export function PublicResellerCatalogGrid({ resellerSlug, shareMessage, products }: Props) {
  const [toast, setToast] = useState<string | null>(null);

  return (
    <>
      {toast ? (
        <p className="mb-3 text-sm text-emerald-700 dark:text-emerald-300" role="status">
          {toast}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {products.map((product) => (
          <CatalogProductCard
            key={product.id}
            product={product}
            resellerSlug={resellerSlug}
            shareMessage={shareMessage}
            publicCatalog={{ resellerSlug }}
            onCartMessage={(msg) => {
              setToast(msg);
              window.setTimeout(() => setToast(null), 2200);
            }}
          />
        ))}
      </div>
    </>
  );
}

"use client";

import { useState } from "react";
import { AdminProductCard } from "@/components/admin/products/AdminProductCard";
import { ProductCreateForm } from "@/components/admin/products/ProductCreateForm";
import { useAdminProducts } from "@/components/admin/products/useAdminProducts";

export default function AdminProductsPage() {
  const {
    products,
    loadProducts,
    message,
    setMessage,
    uploadProductImage,
    addVariantsToProduct,
    updateProduct,
    increaseVariantStock,
    deleteProduct,
  } = useAdminProducts();
  const [showCreateForm, setShowCreateForm] = useState(false);

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Produtos</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Cadastro e gestão de variantes.
        </p>
      </div>

      {message && (
        <p
          className={`mb-3 text-sm ${message.type === "ok" ? "text-emerald-600" : "text-red-600"}`}
          role="status"
        >
          {message.text}
        </p>
      )}

      <div className="mb-4">
        {!showCreateForm ? (
          <button
            type="button"
            onClick={() => setShowCreateForm(true)}
            className="inline-flex rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Novo produto
          </button>
        ) : (
          <div className="space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-md border px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-300"
              >
                Fechar formulário
              </button>
            </div>
            <ProductCreateForm
              onMessage={setMessage}
              onCreated={async () => {
                await loadProducts();
                setShowCreateForm(false);
              }}
            />
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-medium">Produtos cadastrados</h2>
        {products.map((product) => (
          <AdminProductCard
            key={`${product.id}-${product.name}-${product.images.join("|")}-${String(product.basePrice ?? "")}-${product.description ?? ""}-${product.variants.map((v) => `${v.id}:${v.stockQuantity}`).join("|")}`}
            product={product}
            onImageUpload={(file) => void uploadProductImage(product.id, file)}
            onAddVariants={(rows) => void addVariantsToProduct(product.id, rows)}
            onSaveProduct={(payload) => void updateProduct(product.id, payload)}
            onIncreaseStock={(variantId, quantity) => void increaseVariantStock(variantId, quantity)}
            onDeleteProduct={() => void deleteProduct(product.id)}
          />
        ))}
      </div>
    </div>
  );
}

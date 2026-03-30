"use client";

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
  } = useAdminProducts();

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

      <ProductCreateForm onMessage={setMessage} onCreated={loadProducts} />

      <div className="space-y-4">
        <h2 className="text-lg font-medium">Produtos cadastrados</h2>
        {products.map((product) => (
          <AdminProductCard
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

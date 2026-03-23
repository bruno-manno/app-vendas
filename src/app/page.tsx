export default function Home() {
  return (
    <div className="mx-auto w-full max-w-xl p-6">
      <h1 className="text-2xl font-bold">App Vendas MVP</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Mobile-friendly resale management for admin and reseller users.
      </p>

      <div className="mt-6 grid gap-3">
        <a className="rounded border p-3" href="/login">
          Login
        </a>
        <a className="rounded border p-3" href="/reseller/catalog">
          Reseller Catalog
        </a>
        <a className="rounded border p-3" href="/admin/products">
          Admin Products
        </a>
      </div>
    </div>
  );
}

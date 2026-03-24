export default function Home() {
  return (
    <div className="mx-auto w-full max-w-xl p-6">
      <h1 className="text-2xl font-bold">App Vendas — MVP</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Gestão de revenda de roupas para administradora e revendedoras.
      </p>

      <div className="mt-6 grid gap-3">
        <a className="rounded border p-3" href="/login">
          Entrar
        </a>
        <a className="rounded border p-3" href="/reseller/catalog">
          Catálogo da revendedora
        </a>
        <a className="rounded border p-3" href="/admin/products">
          Produtos (admin)
        </a>
      </div>
    </div>
  );
}

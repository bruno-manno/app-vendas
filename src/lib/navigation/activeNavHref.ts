/** Normaliza para comparação (remove barra final, exceto raiz). */
function normPath(path: string): string {
  const t = path.replace(/\/+$/, "");
  return t === "" ? "/" : t;
}

/**
 * Escolhe o `href` do menu mais específico que coincide com `pathname`.
 * Evita marcar `/reseller` (Painel) como ativo em `/reseller/catalog`, etc.
 */
export function resolveActiveNavHref(pathname: string, navHrefs: readonly string[]): string | null {
  const p = normPath(pathname);
  const ranked = [...navHrefs].sort((a, b) => normPath(b).length - normPath(a).length);
  for (const href of ranked) {
    const h = normPath(href);
    if (p === h) return href;
    if (h !== "/" && p.startsWith(`${h}/`)) return href;
  }
  return null;
}

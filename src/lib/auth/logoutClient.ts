/** Encerra sessão no servidor e redireciona para o login (só use em componentes cliente). */
export async function logoutViaApiAndRedirect(loginHref = "/login"): Promise<void> {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    window.location.href = loginHref;
  }
}

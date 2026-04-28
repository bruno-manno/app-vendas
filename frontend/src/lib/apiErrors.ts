/**
 * Maps axios/API errors to a user-visible string (pt-BR where applicable).
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error === null || typeof error !== "object") {
    return fallback;
  }

  const err = error as {
    message?: string;
    response?: { data?: Record<string, unknown> };
  };

  if (!err.response) {
    if (err.message === "Network Error") {
      return "Sem conexão com o servidor. Confirme que a API está rodando. No celular físico, use o IP da sua máquina em EXPO_PUBLIC_API_URL (não use localhost).";
    }
    if (typeof err.message === "string" && err.message.length > 0) {
      return err.message;
    }
    return fallback;
  }

  const data = err.response.data;
  if (!data || typeof data !== "object") {
    return fallback;
  }

  if (typeof data.message === "string" && data.message.length > 0) {
    return data.message;
  }

  if (typeof data.error === "string" && data.error.length > 0) {
    return data.error;
  }

  const rawErrors = data.errors;
  if (Array.isArray(rawErrors) && rawErrors.length > 0) {
    const first = rawErrors[0];
    if (typeof first === "string") return first;
    if (first && typeof first === "object" && "msg" in first && typeof (first as { msg: string }).msg === "string") {
      return (first as { msg: string }).msg;
    }
  }

  return fallback;
}

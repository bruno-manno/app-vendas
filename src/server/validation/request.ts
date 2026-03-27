const DEFAULT_MAX_JSON_BYTES = 1024 * 1024;

export async function parseJsonBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error("Corpo da requisição inválido.");
  }

  const contentLengthRaw = request.headers.get("content-length");
  const contentLength = contentLengthRaw ? Number.parseInt(contentLengthRaw, 10) : 0;
  if (Number.isFinite(contentLength) && contentLength > DEFAULT_MAX_JSON_BYTES) {
    throw new Error("Corpo da requisição excede o limite permitido.");
  }

  try {
    return await request.json();
  } catch {
    throw new Error("Corpo da requisição inválido.");
  }
}

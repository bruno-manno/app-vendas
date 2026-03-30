import { AppError } from "@/core/errors";

const DEFAULT_MAX_JSON_BYTES = 1024 * 1024;

export async function parseJsonBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new AppError("BAD_REQUEST", "Corpo da requisição inválido.");
  }

  const contentLengthRaw = request.headers.get("content-length");
  const contentLength = contentLengthRaw ? Number.parseInt(contentLengthRaw, 10) : 0;
  if (Number.isFinite(contentLength) && contentLength > DEFAULT_MAX_JSON_BYTES) {
    throw new AppError("BAD_REQUEST", "Corpo da requisição excede o limite permitido.");
  }

  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > DEFAULT_MAX_JSON_BYTES) {
      throw new AppError("BAD_REQUEST", "Corpo da requisição excede o limite permitido.");
    }
    return JSON.parse(raw) as unknown;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("BAD_REQUEST", "Corpo da requisição inválido.");
  }
}

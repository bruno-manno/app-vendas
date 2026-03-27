import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, isAppError } from "@/core/errors";

type ErrorDetails = unknown;

function statusToErrorLabel(status: number) {
  if (status === 400) return "Bad Request";
  if (status === 401) return "Unauthorized";
  if (status === 403) return "Forbidden";
  if (status === 404) return "Not Found";
  if (status === 409) return "Conflict";
  if (status === 422) return "Unprocessable Entity";
  if (status === 429) return "Too Many Requests";
  return "Internal Server Error";
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(
  message: string,
  status = 400,
  code?: string,
  meta?: { path?: string; details?: ErrorDetails },
) {
  return NextResponse.json(
    {
      timestamp: new Date().toISOString(),
      status,
      errorType: statusToErrorLabel(status),
      message,
      error: message,
      ...(code ? { code } : {}),
      ...(meta?.path ? { path: meta.path } : {}),
      ...(meta?.details ? { details: meta.details } : {}),
    },
    { status },
  );
}

export function mapAuthError(error: unknown, request?: Request) {
  const path = request ? new URL(request.url).pathname : undefined;
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED") return fail("Não autorizado", 401, "UNAUTHORIZED", { path });
    if (error.message === "FORBIDDEN") return fail("Acesso negado", 403, "FORBIDDEN", { path });
  }
  if (isAppError(error)) {
    return fail(error.expose ? error.message : "Erro inesperado", error.status, error.code, { path });
  }
  return fail("Erro inesperado", 500, "INTERNAL_ERROR", { path });
}

type RouteErrorOptions = {
  fallbackMessage?: string;
  validationStatus?: number;
  domainStatus?: number;
  zodMessage?: (error: ZodError) => string;
  request?: Request;
};

export function mapRouteError(error: unknown, options: RouteErrorOptions = {}) {
  const {
    fallbackMessage = "Erro inesperado",
    validationStatus = 400,
    domainStatus = 400,
    zodMessage,
    request,
  } = options;
  const path = request ? new URL(request.url).pathname : undefined;

  if (error instanceof ZodError) {
    const message = zodMessage ? zodMessage(error) : "Dados inválidos.";
    return fail(message, validationStatus, "BAD_REQUEST", { path, details: error.issues });
  }
  if (isAppError(error)) {
    return fail(error.expose ? error.message : fallbackMessage, error.status, error.code, { path });
  }
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN") {
      return mapAuthError(error, request);
    }
    return fail(fallbackMessage, domainStatus, "BAD_REQUEST", { path });
  }
  return fail(fallbackMessage, 500, "INTERNAL_ERROR", { path });
}

export function internalError(fallbackMessage = "Erro interno do servidor") {
  return fail(fallbackMessage, 500, "INTERNAL_ERROR");
}

export function toAppError(error: unknown, fallbackMessage = "Erro inesperado") {
  if (isAppError(error)) return error;
  if (error instanceof Error) return new AppError("BAD_REQUEST", error.message);
  return new AppError("INTERNAL_ERROR", fallbackMessage, { expose: false });
}

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, isAppError } from "@/core/errors";
import { getRequestIdFromHeaders } from "@/lib/logger";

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
  const response = NextResponse.json(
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
  return response;
}

export function applyRequestIdHeader(response: Response, request?: Request) {
  if (!request) return response;
  const requestId = getRequestIdFromHeaders(request);
  if (requestId) {
    response.headers.set("x-request-id", requestId);
  }
  return response;
}

export function mapAuthError(error: unknown, request?: Request) {
  const path = request ? new URL(request.url).pathname : undefined;
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED")
      return applyRequestIdHeader(fail("Não autorizado", 401, "UNAUTHORIZED", { path }), request);
    if (error.message === "FORBIDDEN")
      return applyRequestIdHeader(fail("Acesso negado", 403, "FORBIDDEN", { path }), request);
  }
  if (isAppError(error)) {
    return applyRequestIdHeader(
      fail(error.expose ? error.message : "Erro inesperado", error.status, error.code, { path }),
      request,
    );
  }
  return applyRequestIdHeader(fail("Erro inesperado", 500, "INTERNAL_ERROR", { path }), request);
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
    return applyRequestIdHeader(
      fail(message, validationStatus, "BAD_REQUEST", { path, details: error.issues }),
      request,
    );
  }
  if (isAppError(error)) {
    return applyRequestIdHeader(
      fail(error.expose ? error.message : fallbackMessage, error.status, error.code, { path }),
      request,
    );
  }
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN") {
      return mapAuthError(error, request);
    }
    return applyRequestIdHeader(fail(fallbackMessage, domainStatus, "BAD_REQUEST", { path }), request);
  }
  return applyRequestIdHeader(fail(fallbackMessage, 500, "INTERNAL_ERROR", { path }), request);
}

export function internalError(fallbackMessage = "Erro interno do servidor") {
  return fail(fallbackMessage, 500, "INTERNAL_ERROR");
}

export function toAppError(error: unknown, fallbackMessage = "Erro inesperado") {
  if (isAppError(error)) return error;
  if (error instanceof Error) return new AppError("BAD_REQUEST", error.message);
  return new AppError("INTERNAL_ERROR", fallbackMessage, { expose: false });
}

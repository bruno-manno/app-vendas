import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, isAppError } from "@/core/errors";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400, code?: string) {
  return NextResponse.json({ error: message, ...(code ? { code } : {}) }, { status });
}

export function mapAuthError(error: unknown) {
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED") return fail("Não autorizado", 401);
    if (error.message === "FORBIDDEN") return fail("Acesso negado", 403);
  }
  if (isAppError(error)) {
    return fail(error.expose ? error.message : "Erro inesperado", error.status, error.code);
  }
  return fail("Erro inesperado", 500);
}

type RouteErrorOptions = {
  fallbackMessage?: string;
  validationStatus?: number;
  domainStatus?: number;
  zodMessage?: (error: ZodError) => string;
};

export function mapRouteError(error: unknown, options: RouteErrorOptions = {}) {
  const {
    fallbackMessage = "Erro inesperado",
    validationStatus = 400,
    domainStatus = 400,
    zodMessage,
  } = options;

  if (error instanceof ZodError) {
    const message = zodMessage ? zodMessage(error) : "Dados inválidos.";
    return fail(message, validationStatus, "BAD_REQUEST");
  }
  if (isAppError(error)) {
    return fail(error.expose ? error.message : fallbackMessage, error.status, error.code);
  }
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN") {
      return mapAuthError(error);
    }
    return fail(fallbackMessage, domainStatus, "BAD_REQUEST");
  }
  return fail(fallbackMessage, 500, "INTERNAL_ERROR");
}

export function internalError(fallbackMessage = "Erro interno do servidor") {
  return fail(fallbackMessage, 500, "INTERNAL_ERROR");
}

export function toAppError(error: unknown, fallbackMessage = "Erro inesperado") {
  if (isAppError(error)) return error;
  if (error instanceof Error) return new AppError("BAD_REQUEST", error.message);
  return new AppError("INTERNAL_ERROR", fallbackMessage, { expose: false });
}

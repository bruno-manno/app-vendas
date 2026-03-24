import { ZodError } from "zod";

/** Returns the first field error message from a Zod error (pt-BR messages on schemas). */
export function zodFirstErrorMessage(error: ZodError): string {
  const first = error.issues[0];
  return first?.message ?? "Dados inválidos.";
}

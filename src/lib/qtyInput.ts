/** Aceita vazio ou só dígitos (permite apagar e redigitar). Retorna null se inválido. */
export function normalizeQtyKeyInput(value: string): string | null {
  if (value === "") return "";
  if (/^\d+$/.test(value)) return value;
  return null;
}

/** Quantidade efetiva ao confirmar (1..max). */
export function parseCommittedQty(raw: string, max: number): number {
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, Math.max(1, max));
}

export function qtyFieldIsSubmittable(raw: string, max: number): boolean {
  if (max < 1) return false;
  const n = parseInt(raw, 10);
  return raw !== "" && Number.isFinite(n) && n >= 1 && n <= max;
}

/** Valor digitado (inteiro) maior que o estoque — para feedback visual. Campo vazio não acusa. */
export function qtyInputExceedsMax(raw: string, max: number): boolean {
  if (max < 1) return false;
  if (raw === "") return false;
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n)) return false;
  return n > max;
}

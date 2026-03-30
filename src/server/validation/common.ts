import { z } from "zod";

export function isSupportedId(value: string) {
  const cuidLike = /^[a-z][a-z0-9]{8,}$/i.test(value);
  const uuidLike = z.uuid().safeParse(value).success;
  return cuidLike || uuidLike;
}

export const idSchema = z
  .string({ message: "ID inválido." })
  .trim()
  .refine((value) => isSupportedId(value), { message: "ID inválido." });

export const imageUrlSchema = z
  .string({ message: "URL da imagem inválida." })
  .trim()
  .refine(
    (value) => value.length === 0 || value.startsWith("/uploads/") || /^https?:\/\//i.test(value),
    { message: "URL da imagem inválida." },
  );

/** Safe client-supplied idempotency token (header/body). */
export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(8, { message: "Chave de idempotência inválida." })
  .max(128, { message: "Chave de idempotência muito longa." });

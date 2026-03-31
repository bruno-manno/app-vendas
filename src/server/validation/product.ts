import { z } from "zod";
import { imageUrlSchema } from "@/server/validation/common";

const variantRowSchema = z.object({
  size: z.string({ message: "Informe o tamanho." }).trim().min(1, { message: "Informe o tamanho." }),
  color: z.string({ message: "Informe a cor." }).trim().min(1, { message: "Informe a cor." }),
  stockQuantity: z
    .number({ message: "Estoque inválido." })
    .int({ message: "Estoque deve ser um número inteiro." })
    .min(0, {
      message: "O estoque não pode ser negativo.",
    }),
  resellerPrice: z
    .number({ message: "Preço revendedora inválido." })
    .nonnegative({ message: "O preço revendedora deve ser zero ou maior." }),
});

export const createProductSchema = z.object({
  name: z
    .string({ message: "Informe o nome do produto." })
    .trim()
    .min(2, { message: "O nome do produto deve ter pelo menos 2 caracteres." }),
  description: z.string({ message: "Descrição inválida." }).optional(),
  basePrice: z.number().nonnegative().optional().nullable(),
  costPrice: z.number().nonnegative().optional().nullable(),
  images: z
    .array(imageUrlSchema.refine((u) => u.length > 0, { message: "URL da imagem inválida." }))
    .min(1, { message: "Adicione pelo menos uma imagem." }),
  variants: z
    .array(variantRowSchema)
    .min(1, { message: "Adicione pelo menos uma variante." }),
});

export const updateProductSchema = z.object({
  name: z.string().min(2, { message: "O nome do produto deve ter pelo menos 2 caracteres." }).optional(),
  description: z.string().nullable().optional(),
  basePrice: z.number().nonnegative().nullable().optional(),
  costPrice: z.number().nonnegative().nullable().optional(),
  isActive: z.boolean().optional(),
  images: z
    .array(imageUrlSchema.refine((u) => u.length > 0, { message: "URL da imagem inválida." }))
    .min(1, { message: "Adicione pelo menos uma imagem." })
    .optional(),
});

export const variantsUpsertSchema = z.object({
  variants: z.array(variantRowSchema, { message: "Variantes inválidas." }).min(1, {
    message: "Adicione pelo menos uma variante.",
  }),
});

/** Query params for GET /api/products (catalog filters) — trimmed and length-bounded. */
export const catalogQuerySchema = z.object({
  name: z
    .string()
    .max(200, { message: "Filtro de nome muito longo." })
    .transform((s) => s.trim()),
  size: z
    .string()
    .max(100, { message: "Filtro de tamanho muito longo." })
    .transform((s) => s.trim()),
  color: z
    .string()
    .max(100, { message: "Filtro de cor muito longo." })
    .transform((s) => s.trim()),
});

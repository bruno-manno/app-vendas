import { z } from "zod";
import { OrderStatus } from "@prisma/client";

function isSupportedId(value: string) {
  // Project uses Prisma cuid() IDs, but we also accept UUID for compatibility.
  const cuidLike = /^[a-z][a-z0-9]{8,}$/i.test(value);
  const uuidLike = z.uuid().safeParse(value).success;
  return cuidLike || uuidLike;
}

const idSchema = z
  .string({ message: "ID inválido." })
  .trim()
  .refine((value) => isSupportedId(value), { message: "ID inválido." });
const imageUrlSchema = z
  .string({ message: "URL da imagem inválida." })
  .trim()
  .refine(
    (value) => value.length === 0 || value.startsWith("/uploads/") || /^https?:\/\//i.test(value),
    { message: "URL da imagem inválida." },
  );

export const loginSchema = z.object({
  email: z
    .string({ message: "Informe um e-mail válido." })
    .trim()
    .email({ message: "E-mail inválido." }),
  password: z
    .string({ message: "Informe a senha." })
    .min(6, { message: "A senha deve ter pelo menos 6 caracteres." }),
});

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

/** Create product with at least one variant (admin) */
export const createProductSchema = z.object({
  name: z
    .string({ message: "Informe o nome do produto." })
    .trim()
    .min(2, { message: "O nome do produto deve ter pelo menos 2 caracteres." }),
  description: z.string({ message: "Descrição inválida." }).optional(),
  imageUrl: imageUrlSchema.optional(),
  variants: z
    .array(variantRowSchema)
    .min(1, { message: "Adicione pelo menos uma variante." }),
});

export const updateProductSchema = z.object({
  name: z.string().min(2, { message: "O nome do produto deve ter pelo menos 2 caracteres." }).optional(),
  description: z.string().nullable().optional(),
  imageUrl: imageUrlSchema.nullable().optional(),
  isActive: z.boolean().optional(),
});

export const productImageSchema = z.object({
  imageUrl: imageUrlSchema.min(1, { message: "Informe a URL da imagem." }),
});

export const variantsUpsertSchema = z.object({
  variants: z.array(variantRowSchema, { message: "Variantes inválidas." }).min(1, {
    message: "Adicione pelo menos uma variante.",
  }),
});

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: idSchema,
        quantity: z
          .number({ message: "Quantidade inválida." })
          .int({ message: "Quantidade inválida." })
          .min(1, {
            message: "Quantidade inválida.",
          }),
      }),
    )
    .min(1, { message: "O carrinho está vazio." }),
});

export const paymentCreateSchema = z.object({
  resellerId: idSchema,
  amount: z
    .number({ message: "Valor do pagamento inválido." })
    .positive({ message: "O valor do pagamento deve ser maior que zero." }),
  note: z
    .string({ message: "Observação inválida." })
    .trim()
    .max(300, { message: "A observação pode ter no máximo 300 caracteres." })
    .optional(),
});

export const orderStatusPatchSchema = z.object({
  status: z.nativeEnum(OrderStatus, {
    message: "Status de pedido inválido.",
  }),
});

export const variantStockPatchSchema = z.object({
  action: z.enum(["increase", "decrease"], {
    message: "Ação inválida. Use increase ou decrease.",
  }),
  quantity: z
    .number({ message: "Quantidade inválida." })
    .int({ message: "Quantidade inválida." })
    .positive({ message: "Quantidade inválida." }),
});

/** Query params for GET /api/products (catalog filters) */
export const catalogQuerySchema = z.object({
  name: z.string().max(200, { message: "Filtro de nome muito longo." }),
  size: z.string().max(100, { message: "Filtro de tamanho muito longo." }),
  color: z.string().max(100, { message: "Filtro de cor muito longo." }),
});

export const idParamSchema = z.object({
  id: idSchema,
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

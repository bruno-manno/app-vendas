import { z } from "zod";
import { OrderStatus } from "@prisma/client";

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
  imageUrl: z.string({ message: "URL da imagem inválida." }).optional(),
  variants: z
    .array(variantRowSchema)
    .min(1, { message: "Adicione pelo menos uma variante." }),
});

export const updateProductSchema = z.object({
  name: z.string().min(2, { message: "O nome do produto deve ter pelo menos 2 caracteres." }).optional(),
  description: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const productImageSchema = z.object({
  imageUrl: z.string().min(1, { message: "Informe a URL da imagem." }),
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
        variantId: z
          .string({ message: "Selecione uma variante válida." })
          .trim()
          .min(1, { message: "Selecione uma variante válida." }),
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
  resellerId: z
    .string({ message: "Selecione uma revendedora." })
    .trim()
    .min(1, { message: "Selecione uma revendedora." }),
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

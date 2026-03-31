import { OrderStatus } from "@prisma/client";
import { z } from "zod";
import { idSchema, idempotencyKeySchema } from "@/server/validation/common";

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
  idempotencyKey: idempotencyKeySchema.optional(),
  referralSlug: z.string().trim().max(80, { message: "Slug inválido." }).optional(),
  orderSource: z.string().trim().max(50, { message: "Origem inválida." }).optional(),
});

export const orderStatusPatchSchema = z.object({
  status: z.union([z.literal(OrderStatus.CANCELLED), z.literal(OrderStatus.ARCHIVED)]),
});

export const resellerCancelSchema = z
  .object({
    reason: z.enum(
      ["CLIENTE_DESISTIU", "ERRO_NO_PEDIDO", "PRODUTO_INDISPONIVEL", "OUTRO"],
      { message: "Motivo inválido." },
    ),
    customReason: z.string().trim().max(300, { message: "Motivo muito longo." }).optional(),
  })
  .refine((value) => value.reason !== "OUTRO" || Boolean(value.customReason), {
    message: "Informe o motivo do cancelamento.",
    path: ["customReason"],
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

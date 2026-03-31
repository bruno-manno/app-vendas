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
});

export const orderStatusPatchSchema = z.object({
  status: z.union([z.literal(OrderStatus.CANCELLED), z.literal(OrderStatus.ARCHIVED)]),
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

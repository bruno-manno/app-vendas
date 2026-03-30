import { z } from "zod";
import { idSchema, idempotencyKeySchema } from "@/server/validation/common";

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
  idempotencyKey: idempotencyKeySchema.optional(),
});

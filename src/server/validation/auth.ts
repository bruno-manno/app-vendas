import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string({ message: "Informe um e-mail válido." })
    .trim()
    .email({ message: "E-mail inválido." }),
  password: z
    .string({ message: "Informe a senha." })
    .min(6, { message: "A senha deve ter pelo menos 6 caracteres." }),
});

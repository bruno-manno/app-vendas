import { z } from "zod";
import { slugify } from "@/lib/slug";

export const resellerProfileUpdateSchema = z.object({
  email: z.email({ message: "E-mail inválido." }).optional(),
  password: z.string().min(6, { message: "A senha deve ter pelo menos 6 caracteres." }).optional(),
  profileImageUrl: z.string().trim().max(1000, { message: "URL da imagem inválida." }).optional(),
  shareMessage: z.string().trim().max(300, { message: "A mensagem deve ter no máximo 300 caracteres." }).optional(),
  resellerSlug: z
    .string()
    .trim()
    .max(80, { message: "Slug inválido." })
    .transform((v) => slugify(v))
    .optional(),
  twoFactorEnabled: z.boolean().optional(),
});

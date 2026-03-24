import { z } from "zod";
import { OrderStatus } from "@prisma/client";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const variantRowSchema = z.object({
  size: z.string().min(1),
  color: z.string().min(1),
  stockQuantity: z.number().int().min(0),
  resellerPrice: z.number().nonnegative(),
});

/** Create product with at least one variant (admin) */
export const createProductSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  variants: z.array(variantRowSchema).min(1),
});

export const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const productImageSchema = z.object({
  imageUrl: z.string().min(1),
});

export const variantsUpsertSchema = z.object({
  variants: z.array(
    z.object({
      size: z.string().min(1),
      color: z.string().min(1),
      stockQuantity: z.number().int().min(0),
      resellerPrice: z.number().nonnegative(),
    }),
  ),
});

export const checkoutSchema = z.object({
  items: z.array(
    z.object({
      variantId: z.string().min(1),
      quantity: z.number().int().min(1),
    }),
  ),
});

export const paymentCreateSchema = z.object({
  resellerId: z.string().min(1),
  amount: z.number().positive(),
  note: z.string().optional(),
});

export const orderStatusPatchSchema = z.object({
  status: z.nativeEnum(OrderStatus),
});

export const variantStockPatchSchema = z.object({
  action: z.enum(["increase", "decrease"]),
  quantity: z.number().int().positive(),
});

/** Query params for GET /api/products (catalog filters) */
export const catalogQuerySchema = z.object({
  name: z.string().max(200),
  size: z.string().max(100),
  color: z.string().max(100),
});

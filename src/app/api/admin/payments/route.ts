import { z } from "zod";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { registerPayment } from "@/server/services/payment.service";
import { paymentCreateSchema } from "@/server/validation/schemas";
import { zodFirstErrorMessage } from "@/server/validation/zod-helpers";

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = paymentCreateSchema.parse(await request.json());

    const payment = await registerPayment({
      resellerId: body.resellerId,
      amount: body.amount,
      note: body.note,
    });

    return ok(payment, 201);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return fail(zodFirstErrorMessage(error), 400);
    }
    return mapAuthError(error);
  }
}

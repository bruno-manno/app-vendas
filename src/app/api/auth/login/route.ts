import { handleLoginPost } from "@/server/controllers/auth/login.controller";
import { applyRequestIdHeader } from "@/lib/api";

export async function POST(request: Request) {
  const response = await handleLoginPost(request);
  return applyRequestIdHeader(response, request);
}

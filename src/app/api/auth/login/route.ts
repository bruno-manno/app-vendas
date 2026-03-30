import { handleLoginPost } from "@/server/controllers/auth/login.controller";

export async function POST(request: Request) {
  return handleLoginPost(request);
}

import { acceptClientLog } from "@/server/controllers/client-logs.controller";

export async function POST(request: Request) {
  return acceptClientLog(request);
}

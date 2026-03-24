import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { UserRole } from "@prisma/client";
import { fail, mapAuthError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(request: Request) {
  try {
    await requireRole(UserRole.ADMIN);

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) return fail("Arquivo ausente", 400);
    if (file.size === 0) return fail("Arquivo vazio", 400);
    if (file.size > MAX_BYTES) return fail("Arquivo muito grande (máx. 4 MB)", 400);
    if (!ALLOWED.has(file.type)) {
      return fail("Use uma imagem JPG, PNG, WebP ou GIF.", 400);
    }

    const ext =
      file.type === "image/jpeg"
        ? ".jpg"
        : file.type === "image/png"
          ? ".png"
          : file.type === "image/webp"
            ? ".webp"
            : ".gif";

    const dir = path.join(process.cwd(), "public", "uploads", "products");
    await mkdir(dir, { recursive: true });

    const name = `${crypto.randomUUID()}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, name), buffer);

    const imageUrl = `/uploads/products/${name}`;
    return ok({ imageUrl });
  } catch (error) {
    return mapAuthError(error);
  }
}

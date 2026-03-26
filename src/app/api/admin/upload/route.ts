import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { fail, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export const POST = withAdminRoute(async (request) => {
  try {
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
    if (error instanceof Error) {
      return fail(error.message, 400);
    }
    return fail("Erro inesperado", 500);
  }
});

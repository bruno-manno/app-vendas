import { mkdir, readdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { fail, ok } from "@/lib/api";
import { withAdminRoute } from "@/lib/api/withRole";
import { getStoreId } from "@/lib/auth";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function normalizeEntityId(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const POST = withAdminRoute(async (request, _context, user) => {
  try {
    const storeId = getStoreId(user);
    const formData = await request.formData();
    const file = formData.get("file");
    const rawEntityId = formData.get("entityId");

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

    const dir = path.join(process.cwd(), "public", "uploads", storeId);
    await mkdir(dir, { recursive: true });

    const entityId = typeof rawEntityId === "string" ? normalizeEntityId(rawEntityId) : "";

    if (entityId) {
      const files = await readdir(dir, { withFileTypes: true });
      const oldFiles = files.filter(
        (entry) => entry.isFile() && entry.name.startsWith(`${entityId}.`) && !entry.name.endsWith(ext),
      );

      await Promise.all(oldFiles.map((fileEntry) => unlink(path.join(dir, fileEntry.name))));
    }

    const name = `${entityId || crypto.randomUUID()}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, name), buffer);

    const imageUrl = `/uploads/${storeId}/${name}`;
    return ok({ imageUrl });
  } catch (error) {
    if (error instanceof Error) {
      return fail(error.message, 400);
    }
    return fail("Erro inesperado", 500);
  }
});

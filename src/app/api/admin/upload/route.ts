import { mkdir, readdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { fail, mapRouteError, ok } from "@/lib/api";
import { withAdminRoute } from "@/server/http/withRole";
import { getStoreId } from "@/lib/auth";
import { slugify } from "@/lib/slug";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_ENTITY_ID_LENGTH = 100;

function detectImageType(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | "image/gif" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }
  if (
    buffer.length >= 6 &&
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x39 || buffer[4] === 0x37) &&
    buffer[5] === 0x61
  ) {
    return "image/gif";
  }
  return null;
}

function normalizeEntityId(value: string) {
  return slugify(value);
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

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = detectImageType(buffer);
    if (!detectedType || detectedType !== file.type) {
      return fail("Arquivo inválido. O conteúdo não corresponde a uma imagem suportada.", 400);
    }

    const ext =
      detectedType === "image/jpeg"
        ? ".jpg"
        : detectedType === "image/png"
          ? ".png"
          : detectedType === "image/webp"
            ? ".webp"
            : ".gif";

    const dir = path.join(process.cwd(), "public", "uploads", storeId);
    await mkdir(dir, { recursive: true });

    const entityId = typeof rawEntityId === "string" ? normalizeEntityId(rawEntityId) : "";
    if (entityId.length > MAX_ENTITY_ID_LENGTH) {
      return fail("Identificador da entidade inválido.", 400);
    }

    if (entityId) {
      const files = await readdir(dir, { withFileTypes: true });
      const oldFiles = files.filter(
        (entry) => entry.isFile() && entry.name.startsWith(`${entityId}.`) && !entry.name.endsWith(ext),
      );

      await Promise.all(oldFiles.map((fileEntry) => unlink(path.join(dir, fileEntry.name))));
    }

    const name = `${entityId || crypto.randomUUID()}${ext}`;
    await writeFile(path.join(dir, name), buffer);

    const imageUrl = `/uploads/${storeId}/${name}`;
    return ok({ imageUrl });
  } catch (error) {
    return mapRouteError(error, {
      request,
      fallbackMessage: "Não foi possível enviar a imagem.",
    });
  }
});

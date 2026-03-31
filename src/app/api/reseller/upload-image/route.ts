import { randomUUID } from "crypto";
import { mkdir, readdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { fail, mapRouteError, ok } from "@/lib/api";
import { getStoreId } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { withResellerRoute } from "@/server/http/withRole";
import {
  ALLOWED_IMAGE_MIME,
  MAX_IMAGE_BYTES,
  detectImageType,
  extForMime,
} from "@/lib/storage/detectImageType";
import { isObjectStorageConfigured, putPublicObject } from "@/lib/storage/objectStorage";

async function saveLocalDev(
  storeId: string,
  entityId: string,
  ext: string,
  buffer: Buffer,
): Promise<string> {
  const dir = path.join(process.cwd(), "public", "uploads", storeId);
  await mkdir(dir, { recursive: true });
  if (entityId) {
    const files = await readdir(dir, { withFileTypes: true });
    const oldFiles = files.filter(
      (entry) => entry.isFile() && entry.name.startsWith(`${entityId}.`) && !entry.name.endsWith(ext),
    );
    await Promise.all(oldFiles.map((entry) => unlink(path.join(dir, entry.name))));
  }
  const name = `${entityId || randomUUID()}${ext}`;
  await writeFile(path.join(dir, name), buffer);
  return `/uploads/${storeId}/${name}`;
}

export const POST = withResellerRoute(async (request, _context, user) => {
  try {
    const storeId = getStoreId(user);
    const formData = await request.formData();
    const file = formData.get("file");
    const entityId = slugify(String(formData.get("entityId") ?? "profile"));

    if (!(file instanceof File)) return fail("Arquivo ausente", 400);
    if (file.size <= 0) return fail("Arquivo vazio", 400);
    if (file.size > MAX_IMAGE_BYTES) return fail("Arquivo muito grande (máx. 4 MB)", 400);
    if (!ALLOWED_IMAGE_MIME.has(file.type)) return fail("Use uma imagem JPG, PNG, WebP ou GIF.", 400);

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = detectImageType(buffer);
    if (!detectedType || detectedType !== file.type) {
      return fail("Arquivo inválido. O conteúdo não corresponde a uma imagem suportada.", 400);
    }
    const ext = extForMime(detectedType);

    const imageUrl = isObjectStorageConfigured()
      ? await putPublicObject(`stores/${storeId}/${entityId || randomUUID()}${ext}`, buffer, detectedType)
      : await saveLocalDev(storeId, entityId, ext, buffer);

    return ok({ imageUrl });
  } catch (error) {
    return mapRouteError(error, {
      request,
      fallbackMessage: "Não foi possível enviar a imagem.",
    });
  }
});

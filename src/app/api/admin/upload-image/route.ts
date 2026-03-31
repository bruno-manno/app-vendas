import { randomUUID } from "crypto";
import { mkdir, readdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { fail, mapRouteError, ok } from "@/lib/api";
import { getStoreId } from "@/lib/auth";
import { logError, withRequestLogPayload } from "@/lib/logger";
import { slugify } from "@/lib/slug";
import { withAdminRoute } from "@/server/http/withRole";
import {
  ALLOWED_IMAGE_MIME,
  MAX_IMAGE_BYTES,
  detectImageType,
  extForMime,
} from "@/lib/storage/detectImageType";
import { isObjectStorageConfigured, putPublicObject } from "@/lib/storage/objectStorage";

const MAX_ENTITY_ID_LENGTH = 100;

function normalizeEntityId(value: string) {
  return slugify(value);
}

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
    await Promise.all(oldFiles.map((fileEntry) => unlink(path.join(dir, fileEntry.name))));
  }

  const name = `${entityId || randomUUID()}${ext}`;
  await writeFile(path.join(dir, name), buffer);
  return `/uploads/${storeId}/${name}`;
}

export const POST = withAdminRoute(async (request, _context, user) => {
  try {
    const storeId = getStoreId(user);
    const formData = await request.formData();
    const file = formData.get("file");
    const rawEntityId = formData.get("entityId");

    if (!(file instanceof File)) return fail("Arquivo ausente", 400);
    if (file.size === 0) return fail("Arquivo vazio", 400);
    if (file.size > MAX_IMAGE_BYTES) return fail("Arquivo muito grande (máx. 4 MB)", 400);
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      return fail("Use uma imagem JPG, PNG, WebP ou GIF.", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = detectImageType(buffer);
    if (!detectedType || detectedType !== file.type) {
      return fail("Arquivo inválido. O conteúdo não corresponde a uma imagem suportada.", 400);
    }

    const ext = extForMime(detectedType);

    const entityId = typeof rawEntityId === "string" ? normalizeEntityId(rawEntityId) : "";
    if (entityId.length > MAX_ENTITY_ID_LENGTH) {
      return fail("Identificador da entidade inválido.", 400);
    }

    let imageUrl: string;

    if (isObjectStorageConfigured()) {
      const key = `stores/${storeId}/${entityId || randomUUID()}${ext}`;
      try {
        imageUrl = await putPublicObject(key, buffer, detectedType);
      } catch (err) {
        logError("storage.upload_failed", err, withRequestLogPayload(request, { storeId, key }));
        return fail("Não foi possível enviar a imagem ao armazenamento.", 500);
      }
    } else if (process.env.NODE_ENV === "development") {
      imageUrl = await saveLocalDev(storeId, entityId, ext, buffer);
    } else {
      return fail(
        "Armazenamento de imagens não configurado. Defina STORAGE_BUCKET, STORAGE_ACCESS_KEY, STORAGE_SECRET_KEY e STORAGE_PUBLIC_URL no ambiente.",
        503,
      );
    }

    return ok({ imageUrl });
  } catch (error) {
    return mapRouteError(error, {
      request,
      fallbackMessage: "Não foi possível enviar a imagem.",
    });
  }
});

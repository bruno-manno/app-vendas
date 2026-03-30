import { db } from "@/server/db/client";

export async function findStoreByPublicSlug(slug: string) {
  return db.store.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true },
  });
}

export async function findStoreSummaryBySlug(slug: string) {
  return db.store.findUnique({
    where: { slug },
    select: { id: true, name: true },
  });
}

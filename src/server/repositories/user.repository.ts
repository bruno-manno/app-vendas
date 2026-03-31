import { UserRole } from "@prisma/client";
import { db } from "@/server/db/client";
import { slugify } from "@/lib/slug";

export async function findResellers(storeId: string, params: { skip: number; take: number }) {
  return db.user.findMany({
    where: { storeId, role: UserRole.RESELLER },
    select: { id: true, name: true, email: true, resellerSlug: true },
    orderBy: { createdAt: "asc" },
    skip: params.skip,
    take: params.take,
  });
}

export async function findResellersByName(storeId: string) {
  return db.user.findMany({
    where: { storeId, role: UserRole.RESELLER },
    select: { id: true, name: true, email: true, resellerSlug: true },
    orderBy: { name: "asc" },
  });
}

export async function ensureUniqueResellerSlug(storeId: string, nameOrSlug: string, userId?: string) {
  const base = slugify(nameOrSlug, "revendedora");
  let suffix = 0;
  while (suffix < 200) {
    const candidate = suffix === 0 ? base : `${base}-${suffix + 1}`;
    const existing = await db.user.findFirst({
      where: {
        storeId,
        resellerSlug: candidate,
        ...(userId ? { NOT: { id: userId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    suffix += 1;
  }
  return `${base}-${Date.now()}`;
}

export async function findResellerBySlug(storeId: string, resellerSlug: string) {
  return db.user.findFirst({
    where: { storeId, role: UserRole.RESELLER, resellerSlug },
    select: {
      id: true,
      name: true,
      email: true,
      resellerSlug: true,
      shareMessage: true,
      profileImageUrl: true,
    },
  });
}

export async function findResellerPublicBySlug(resellerSlug: string) {
  return db.user.findFirst({
    where: { role: UserRole.RESELLER, resellerSlug },
    select: {
      id: true,
      name: true,
      storeId: true,
      resellerSlug: true,
      shareMessage: true,
    },
  });
}

export async function updateResellerProfile(
  userId: string,
  data: {
    email?: string;
    passwordHash?: string;
    profileImageUrl?: string;
    shareMessage?: string;
    resellerSlug?: string;
    twoFactorEnabled?: boolean;
  },
) {
  return db.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      storeId: true,
      profileImageUrl: true,
      resellerSlug: true,
      shareMessage: true,
      twoFactorEnabled: true,
    },
  });
}

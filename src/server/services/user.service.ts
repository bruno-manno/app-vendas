import { hashPassword } from "@/lib/auth";
import {
  ensureUniqueResellerSlug,
  findResellerBySlug,
  findResellers,
  findResellersWithStats,
  updateResellerProfile,
} from "@/server/repositories/user.repository";

export async function listResellers(storeId: string, pagination: { skip: number; take: number }) {
  return findResellers(storeId, pagination);
}

export async function listResellersDetailed(
  storeId: string,
  pagination: { skip: number; take: number },
) {
  return findResellersWithStats(storeId, pagination);
}

export async function getResellerBySlug(storeId: string, slug: string) {
  return findResellerBySlug(storeId, slug);
}

export async function saveResellerProfile(
  user: { id: string; storeId: string; name: string },
  input: {
    email?: string;
    password?: string;
    profileImageUrl?: string;
    shareMessage?: string;
    resellerSlug?: string;
    twoFactorEnabled?: boolean;
  },
) {
  const nextSlug = input.resellerSlug
    ? await ensureUniqueResellerSlug(user.storeId, input.resellerSlug, user.id)
    : undefined;
  const nextPasswordHash = input.password ? await hashPassword(input.password) : undefined;

  return updateResellerProfile(user.id, {
    email: input.email,
    passwordHash: nextPasswordHash,
    profileImageUrl: input.profileImageUrl,
    shareMessage: input.shareMessage,
    resellerSlug: nextSlug,
    twoFactorEnabled: input.twoFactorEnabled,
  });
}

export async function ensureResellerSlugForUser(user: {
  id: string;
  storeId: string | null;
  role: "ADMIN" | "RESELLER";
  name: string;
  resellerSlug?: string | null;
}) {
  if (user.role !== "RESELLER" || !user.storeId || user.resellerSlug) return user.resellerSlug ?? null;
  const generated = await ensureUniqueResellerSlug(user.storeId, user.name, user.id);
  await updateResellerProfile(user.id, { resellerSlug: generated });
  return generated;
}

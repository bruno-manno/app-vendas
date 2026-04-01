import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SharedCatalogCartDock } from "@/components/catalog/SharedCatalogCartDock";
import { findResellerPublicBySlug } from "@/server/repositories/user.repository";

type Props = {
  children: ReactNode;
  params: Promise<{ resellerSlug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { resellerSlug } = await params;
  const reseller = await findResellerPublicBySlug(resellerSlug);
  const label = reseller?.name?.trim() || resellerSlug;
  return { title: `Catálogo - ${label}` };
}

export default async function SharedCatalogLayout({ children, params }: Props) {
  const { resellerSlug } = await params;
  return (
    <>
      {children}
      <SharedCatalogCartDock key={resellerSlug} resellerSlug={resellerSlug} />
    </>
  );
}

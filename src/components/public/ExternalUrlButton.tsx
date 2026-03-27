"use client";

import { openExternalUrl } from "@/lib/mobile/client";

type Props = {
  href: string;
  label: string;
  className: string;
};

export function ExternalUrlButton({ href, label, className }: Props) {
  return (
    <button type="button" onClick={() => void openExternalUrl(href)} className={className}>
      {label}
    </button>
  );
}

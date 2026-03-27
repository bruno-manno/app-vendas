"use client";

import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";

export function isCapacitorApp() {
  if (typeof window === "undefined") return false;
  return Capacitor.isNativePlatform() || Boolean((window as Window & { Capacitor?: unknown }).Capacitor);
}

export async function openExternalUrl(url: string) {
  if (!url) return;
  if (isCapacitorApp()) {
    await Browser.open({ url });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

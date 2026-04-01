"use client";

import { App } from "@capacitor/app";
import { useEffect } from "react";
import { isCapacitorApp } from "@/lib/mobile/client";

function postClientLog(payload: Record<string, unknown>) {
  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/client-logs", blob);
      return;
    }
    void fetch("/api/client-logs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
    });
  } catch {
    // Ignore telemetry failure.
  }
}

export function MobileRuntimeBootstrap() {
  useEffect(() => {
    if (!isCapacitorApp()) return;

    let backListener: { remove: () => Promise<void> } | undefined;
    let backListenerCancelled = false;
    void (async () => {
      const handle = await App.addListener("backButton", ({ canGoBack }) => {
        if (canGoBack) {
          window.history.back();
          return;
        }
        void App.exitApp();
      });
      if (backListenerCancelled) {
        await handle.remove();
        return;
      }
      backListener = handle;
    })();

    const onError = (event: ErrorEvent) => {
      console.error("[mobile-webview-error]", event.error ?? event.message);
      postClientLog({
        level: "error",
        source: "mobile-webview",
        message: event.message || "window_error",
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const message =
        typeof event.reason === "string"
          ? event.reason
          : event.reason instanceof Error
            ? event.reason.message
            : "unhandled_promise_rejection";
      console.error("[mobile-webview-rejection]", event.reason);
      postClientLog({
        level: "error",
        source: "mobile-webview",
        message,
      });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    postClientLog({
      level: "info",
      source: "mobile-webview",
      message: "mobile_runtime_bootstrap_initialized",
      userAgent: navigator.userAgent,
    });

    return () => {
      backListenerCancelled = true;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
      void backListener?.remove();
    };
  }, []);

  return null;
}

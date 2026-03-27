"use client";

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
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return null;
}

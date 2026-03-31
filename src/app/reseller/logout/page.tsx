"use client";

import { useEffect } from "react";

export default function ResellerLogoutPage() {
  useEffect(() => {
    const run = async () => {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/login";
    };
    void run();
  }, []);
  return <p className="p-4 text-sm text-zinc-600">Saindo...</p>;
}

"use client";

import { useEffect } from "react";
import { logoutViaApiAndRedirect } from "@/lib/auth/logoutClient";

export default function ResellerLogoutPage() {
  useEffect(() => {
    void logoutViaApiAndRedirect();
  }, []);
  return <p className="p-4 text-sm text-zinc-600">Saindo...</p>;
}

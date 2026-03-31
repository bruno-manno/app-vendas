import type { AdminDefaultHome } from "@prisma/client";

export function adminHomePath(home: AdminDefaultHome | null | undefined): string {
  switch (home) {
    case "ORDERS":
      return "/admin/orders";
    case "PRODUCTS":
      return "/admin/products";
    case "RESELLERS":
      return "/admin/resellers";
    case "DASHBOARD":
    default:
      return "/admin/dashboard";
  }
}

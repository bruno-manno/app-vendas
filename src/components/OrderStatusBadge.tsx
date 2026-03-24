import type { OrderStatus } from "@prisma/client";

const labelByStatus: Record<OrderStatus, string> = {
  PENDING: "Pendente",
  PREPARING: "Preparando",
  SHIPPED: "Enviado",
  CANCELLED: "Cancelado",
};

const styleByStatus: Record<OrderStatus, string> = {
  PENDING:
    "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100",
  PREPARING:
    "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-100",
  SHIPPED:
    "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100",
  CANCELLED:
    "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styleByStatus[status]}`}
    >
      {labelByStatus[status]}
    </span>
  );
}

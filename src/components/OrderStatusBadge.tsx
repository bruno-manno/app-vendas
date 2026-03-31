import type { OrderStatus } from "@prisma/client";

const labelByStatus: Record<OrderStatus, string> = {
  PENDING: "Legado",
  PAID: "Pago",
  SHIPPED: "Enviado",
  RECEIVED: "Recebido",
  CANCELLED: "Cancelado",
  ARCHIVED: "Arquivado",
};

const styleByStatus: Record<OrderStatus, string> = {
  PENDING:
    "inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300",
  PAID: "inline-flex rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-900 dark:bg-red-950 dark:text-red-100",
  SHIPPED:
    "inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  RECEIVED:
    "inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  CANCELLED:
    "inline-flex rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100",
  ARCHIVED:
    "inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-800 dark:bg-slate-800 dark:text-slate-100",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={styleByStatus[status]} title={labelByStatus[status]}>
      {labelByStatus[status]}
    </span>
  );
}

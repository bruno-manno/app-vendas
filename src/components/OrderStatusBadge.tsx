import type { OrderStatus } from "@prisma/client";

const labelByStatus: Record<OrderStatus, string> = {
  PENDING: "Pendente",
  PREPARING: "Em preparação",
  SHIPPED: "Enviado",
  CANCELLED: "Cancelado",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className="rounded border px-2 py-1 text-xs font-medium">{labelByStatus[status]}</span>
  );
}

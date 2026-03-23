import type { OrderStatus } from "@prisma/client";

const labelByStatus: Record<OrderStatus, string> = {
  PENDING: "Pending",
  PREPARING: "Preparing",
  SHIPPED: "Shipped",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className="rounded border px-2 py-1 text-xs font-medium">{labelByStatus[status]}</span>
  );
}

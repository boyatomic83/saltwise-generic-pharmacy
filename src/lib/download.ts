import type { Order } from "@/types";
import { orderSummaryText } from "./order";

/** Browser-only: saves the plain-text receipt for an order. */
export function downloadOrderSummary(order: Order) {
  const blob = new Blob([orderSummaryText(order)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${order.id}-summary.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

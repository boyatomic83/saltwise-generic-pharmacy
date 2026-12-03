import type { Order } from "@/types";
import { formatINR } from "@/lib/pricing";

/** Itemised order breakdown shared by the confirmation screen and order history. */
export function OrderDetails({ order }: { order: Order }) {
  return (
    <div className="rounded-xl border border-slate-200">
      <ul className="divide-y divide-slate-100">
        {order.lines.map((line) => (
          <li key={line.medicineId} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-slate-900">
                {line.variant === "generic" ? line.genericName : line.brandName}
              </p>
              <p className="text-xs text-slate-500">
                {line.variant === "generic" ? `Generic for ${line.brandName}` : "Branded"} · {line.quantity} ×{" "}
                {formatINR(line.unitPrice)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-semibold text-slate-900 tabular-nums">{formatINR(line.lineTotal)}</p>
              {line.lineSaving > 0 && (
                <p className="text-xs text-teal-700 tabular-nums">saved {formatINR(line.lineSaving)}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <dl className="space-y-1 border-t border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">
        <div className="flex justify-between text-slate-600">
          <dt>Branded MRP total</dt>
          <dd className="tabular-nums">{formatINR(order.brandedTotal)}</dd>
        </div>
        <div className="flex justify-between text-teal-700">
          <dt>Generic discount</dt>
          <dd className="tabular-nums">− {formatINR(order.totalSaved)}</dd>
        </div>
        <div className="flex justify-between text-slate-600">
          <dt>Delivery</dt>
          <dd>FREE</dd>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-1 font-bold text-slate-900">
          <dt>Net paid</dt>
          <dd className="tabular-nums">{formatINR(order.netPayable)}</dd>
        </div>
      </dl>
    </div>
  );
}

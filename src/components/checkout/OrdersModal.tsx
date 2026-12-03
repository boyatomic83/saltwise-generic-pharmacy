"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { ChevronDown, Download, History, LoaderCircle, Lock, PackageCheck } from "lucide-react";
import type { SessionUser } from "@/types";
import { useOrders } from "@/hooks/useAccountData";
import { formatINR } from "@/lib/pricing";
import { formatEta } from "@/lib/delivery";
import { downloadOrderSummary } from "@/lib/download";
import { useSessionUser } from "@/components/auth/AuthProvider";
import { CloseButton, Modal } from "@/components/ui/Modal";
import { OrderDetails } from "./OrderDetails";

const Spinner = () => (
  <p className="flex items-center justify-center gap-2 py-12 text-sm text-slate-600">
    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
    Loading your orders…
  </p>
);

export function OrdersModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="orders-title">
      <Suspense fallback={<Spinner />}>
        <OrdersContent onClose={onClose} />
      </Suspense>
    </Modal>
  );
}

function OrdersContent({ onClose }: { onClose: () => void }) {
  const user = useSessionUser();
  if (!user) {
    return (
      <>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="orders-title" className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <History className="size-5 text-teal-700" aria-hidden="true" />
            My Orders
          </h2>
          <CloseButton onClick={onClose} />
        </div>
        <div className="px-5 py-10 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
            <Lock className="size-7" aria-hidden="true" />
          </span>
          <p className="mt-3 font-semibold text-slate-900">Sign in to see your orders</p>
          <p className="mt-1 text-sm text-slate-600">Your order history is saved securely to your account.</p>
          <Link
            href="/login?next=/"
            className="mt-5 inline-block rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            Sign in
          </Link>
        </div>
      </>
    );
  }
  return <SignedInOrders user={user} onClose={onClose} />;
}

function SignedInOrders({ user, onClose }: { user: SessionUser; onClose: () => void }) {
  const { orders, loading, error } = useOrders(user.id);
  const [expanded, setExpanded] = useState<string | null>(null);
  const lifetimeSaved = orders.reduce((sum, o) => sum + o.totalSaved, 0);

  return (
    <>
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2 id="orders-title" className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <History className="size-5 text-teal-700" aria-hidden="true" />
            My Orders
          </h2>
          {orders.length > 0 && (
            <p className="text-xs text-slate-500">
              {orders.length} order{orders.length === 1 ? "" : "s"} · {formatINR(lifetimeSaved)} saved in
              total
            </p>
          )}
        </div>
        <CloseButton onClick={onClose} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {error && (
          <p role="alert" className="mb-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        {loading ? (
          <Spinner />
        ) : orders.length === 0 ? (
          <div className="py-10 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-teal-700">
              <PackageCheck className="size-7" aria-hidden="true" />
            </span>
            <p className="mt-3 font-semibold text-slate-900">No orders yet</p>
            <p className="mt-1 text-sm text-slate-600">
              Orders you place are saved to your account.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {orders.map((order) => {
              const open = expanded === order.id;
              return (
                <li key={order.id} className="rounded-2xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : order.id)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-3 p-3.5 text-left"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-semibold text-slate-900">{order.id}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        · {order.lines.length} item{order.lines.length === 1 ? "" : "s"} · ETA{" "}
                        {formatEta(order.delivery.eta)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-right">
                      <div>
                        <p className="text-sm font-bold text-slate-900 tabular-nums">{formatINR(order.netPayable)}</p>
                        {order.totalSaved > 0 && (
                          <p className="text-xs font-medium text-teal-700 tabular-nums">
                            saved {formatINR(order.totalSaved)}
                          </p>
                        )}
                      </div>
                      <ChevronDown
                        className={`size-4 text-slate-400 transition ${open ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                  {open && (
                    <div className="space-y-3 border-t border-slate-100 p-3.5">
                      <OrderDetails order={order} />
                      <button
                        type="button"
                        onClick={() => downloadOrderSummary(order)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <Download className="size-4" aria-hidden="true" />
                        Download summary
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

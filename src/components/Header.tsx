"use client";

import { Suspense } from "react";
import Link from "next/link";
import { History, Pill, ShoppingCart } from "lucide-react";
import { HeaderAccount } from "./HeaderAccount";

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenOrders: () => void;
}

export function Header({ cartCount, onOpenCart, onOpenOrders }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="SaltWise home">
          <span className="grid size-9 place-items-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Pill className="size-5" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-bold tracking-tight text-slate-900">SaltWise</span>
            <span className="block text-[11px] font-medium tracking-wide text-teal-700 uppercase">
              Generic Pharmacy
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onOpenOrders}
            className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none sm:flex"
          >
            <History className="size-5" aria-hidden="true" />
            My Orders
          </button>
          <Suspense fallback={<span className="block h-9 w-20 animate-pulse rounded-full bg-slate-100" aria-hidden="true" />}>
            <HeaderAccount onOpenOrders={onOpenOrders} />
          </Suspense>
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
            className="relative flex items-center gap-2 rounded-full bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <ShoppingCart className="size-5" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            <span className="grid min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-bold text-teal-800">
              {cartCount}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, History, LogIn, LogOut, ShieldCheck } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { useSessionUser } from "./auth/AuthProvider";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function HeaderAccount({ onOpenOrders }: { onOpenOrders: () => void }) {
  const user = useSessionUser();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <Link
        href="/login"
        className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none"
      >
        <LogIn className="size-5" aria-hidden="true" />
        <span>Sign in</span>
      </Link>
    );
  }

  const item =
    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        className="flex items-center gap-1.5 rounded-full py-1 pr-2 pl-1 transition hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none"
      >
        <span className="grid size-8 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-teal-800">
          {initials(user.name) || "?"}
        </span>
        <span className="hidden max-w-28 truncate text-sm font-medium text-slate-700 md:block">
          {user.name.split(" ")[0]}
        </span>
        <ChevronDown className="size-4 text-slate-400" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-fade-in absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          <div className="border-b border-slate-100 px-3 pt-1 pb-2.5">
            <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            {user.role === "pharmacist" && (
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Pharmacist{user.pharmacistRegNo ? ` · ${user.pharmacistRegNo}` : ""}
              </p>
            )}
          </div>
          <div className="pt-1.5">
            {user.role === "pharmacist" && (
              <Link role="menuitem" href="/pharmacist" className={item} onClick={() => setOpen(false)}>
                <ShieldCheck className="size-4 text-teal-700" aria-hidden="true" />
                Pharmacist dashboard
              </Link>
            )}
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={() => {
                setOpen(false);
                onOpenOrders();
              }}
            >
              <History className="size-4 text-slate-500" aria-hidden="true" />
              My orders
            </button>
            <form action={signOut}>
              <button type="submit" role="menuitem" className={item}>
                <LogOut className="size-4 text-slate-500" aria-hidden="true" />
                Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { ArrowRight, Lock, LogIn } from "lucide-react";
import type { SessionUser } from "@/types";
import type { CartTotals } from "@/lib/pricing";
import { formatINR } from "@/lib/pricing";
import { rxCoverage } from "@/lib/rx";
import { usePrescriptions } from "@/hooks/useAccountData";
import { useSessionUser } from "@/components/auth/AuthProvider";

const buttonClass =
  "flex w-full items-center justify-between gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none";

interface FooterProps {
  totals: CartTotals;
  onCheckout: () => void;
}

export function CheckoutFooter({ totals, onCheckout }: FooterProps) {
  const user = useSessionUser();
  if (!user) {
    return (
      <Link href="/login?next=/" className={buttonClass}>
        <span className="flex items-center gap-2">
          <LogIn className="size-4" aria-hidden="true" />
          Sign in to checkout
        </span>
        <span className="tabular-nums">{formatINR(totals.netPayable)}</span>
      </Link>
    );
  }
  return <SignedInFooter user={user} totals={totals} onCheckout={onCheckout} />;
}

function SignedInFooter({ user, totals, onCheckout }: FooterProps & { user: SessionUser }) {
  const { prescriptions, loading } = usePrescriptions(user.id);
  const states = [...rxCoverage(totals.rxLines, prescriptions).values()].map((s) => s.state);

  const blocked = !totals.rxRequired
    ? null
    : loading
      ? "Checking your prescriptions…"
      : states.includes("uncovered")
        ? "Upload a prescription to continue"
        : states.includes("pending")
          ? "Waiting for the pharmacist to verify your prescription"
          : null;

  return (
    <>
      {blocked && (
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-amber-800">
          <Lock className="size-3.5" aria-hidden="true" />
          {blocked}
        </p>
      )}
      <button type="button" onClick={onCheckout} disabled={Boolean(blocked)} className={buttonClass}>
        <span>Proceed to Checkout</span>
        <span className="flex items-center gap-1.5 tabular-nums">
          {formatINR(totals.netPayable)}
          <ArrowRight className="size-4" aria-hidden="true" />
        </span>
      </button>
    </>
  );
}

export function CheckoutFooterFallback({ totals }: { totals: CartTotals }) {
  return (
    <button type="button" disabled className={buttonClass}>
      <span>Proceed to Checkout</span>
      <span className="tabular-nums">{formatINR(totals.netPayable)}</span>
    </button>
  );
}

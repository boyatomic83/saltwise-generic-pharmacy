import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Pill } from "lucide-react";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-br from-teal-50 via-white to-emerald-50">
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-4 pt-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="SaltWise home">
          <span className="grid size-9 place-items-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Pill className="size-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">SaltWise</span>
        </Link>
        <Link href="/" className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to store
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-teal-900/5 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <Lock className="size-3.5" aria-hidden="true" />
          Passwords are salted and hashed with scrypt; sessions use secure HTTP-only cookies.
        </p>
      </main>
    </div>
  );
}

export function AuthFormSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
      <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
      <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
    </div>
  );
}

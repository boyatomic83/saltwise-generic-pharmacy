import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CircleCheck, CircleX, ExternalLink, FileText, Inbox, LogOut, Pill, ShieldCheck } from "lucide-react";
import type { SessionUser } from "@/types";
import { signOut } from "@/app/actions/auth";
import { getCurrentUser } from "@/server/auth/session";
import { countPending, listForReview, type ReviewQueueItem } from "@/server/prescriptions";
import { getMedicine } from "@/lib/medicines";
import { AutoRefresh } from "@/components/pharmacist/AutoRefresh";
import { ReviewForm, type RequestedMedicine } from "@/components/pharmacist/ReviewForm";

export const metadata: Metadata = { title: "Pharmacist dashboard · SaltWise" };

export default function PharmacistPage({ searchParams }: PageProps<"/pharmacist">) {
  return (
    <div className="min-h-dvh bg-slate-50">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const formatDateTime = (ms: number) =>
  new Date(ms).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function requestedMedicines(ids: string[]): RequestedMedicine[] {
  return ids.flatMap((id) => {
    const m = getMedicine(id);
    return m ? [{ id: m.id, brandName: m.brandName, saltComposition: m.saltComposition, packSize: m.packSize }] : [];
  });
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/pharmacist">["searchParams"] }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/pharmacist");
  if (user.role !== "pharmacist") return <AccessDenied />;

  const { tab } = await searchParams;
  const view = tab === "reviewed" ? "reviewed" : "pending";
  const [items, pendingCount] = await Promise.all([listForReview(view), countPending()]);

  return (
    <>
      <AutoRefresh />
      <DashboardHeader user={user} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Prescription review</h1>
            <p className="mt-1 text-sm text-slate-600">
              Check each prescription for the doctor&apos;s name, registration number, signature and date, and
              confirm every requested medicine is on it.
            </p>
          </div>
          <nav className="flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200" aria-label="Queue">
            {(
              [
                ["pending", `Pending (${pendingCount})`],
                ["reviewed", "Reviewed"],
              ] as const
            ).map(([key, label]) => (
              <Link
                key={key}
                href={key === "pending" ? "/pharmacist" : "/pharmacist?tab=reviewed"}
                aria-current={view === key ? "page" : undefined}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  view === key ? "bg-teal-700 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-6 space-y-5">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Inbox className="mx-auto size-10 text-slate-300" aria-hidden="true" />
              <p className="mt-3 font-semibold text-slate-900">
                {view === "pending" ? "No prescriptions waiting" : "Nothing reviewed yet"}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {view === "pending" ? "New uploads appear here automatically." : "Approved and rejected prescriptions show up here."}
              </p>
            </div>
          ) : view === "pending" ? (
            items.map((item) => <PendingItem key={item.id} item={item} />)
          ) : (
            items.map((item) => <ReviewedItem key={item.id} item={item} />)
          )}
        </div>
      </main>
    </>
  );
}

function FilePreview({ item }: { item: ReviewQueueItem }) {
  const url = item.isSample ? "/sample-prescription.svg" : `/api/prescriptions/${item.id}/file`;
  return (
    <div className="flex flex-col gap-2">
      {item.mimeType === "application/pdf" ? (
        <iframe src={url} title={`Prescription ${item.fileName}`} className="h-[560px] w-full rounded-xl border border-slate-200 bg-white" />
      ) : (
        <a href={url} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border border-slate-200 bg-white">
          <Image
            src={url}
            alt={`Prescription uploaded by ${item.patientName}`}
            width={600}
            height={780}
            unoptimized
            className="h-auto max-h-[560px] w-full object-contain"
          />
        </a>
      )}
      <a href={url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline">
        <ExternalLink className="size-3.5" aria-hidden="true" />
        Open full size
      </a>
    </div>
  );
}

function PendingItem({ item }: { item: ReviewQueueItem }) {
  return (
    <article className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-[minmax(0,1fr)_420px]">
      <FilePreview item={item} />
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Patient</p>
          <p className="font-semibold text-slate-900">{item.patientName}</p>
          <p className="text-sm text-slate-500">{item.patientEmail}</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <FileText className="size-3.5" aria-hidden="true" />
            {item.isSample ? "Sample prescription (demo)" : item.fileName} · uploaded {formatDateTime(item.createdAt)}
          </p>
        </div>
        <ReviewForm prescriptionId={item.id} medicines={requestedMedicines(item.requestedMedicineIds)} />
      </div>
    </article>
  );
}

function ReviewedItem({ item }: { item: ReviewQueueItem }) {
  const approved = item.status === "approved";
  const meds = requestedMedicines(approved ? item.approvedMedicineIds : item.requestedMedicineIds);
  return (
    <article className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="min-w-0 space-y-1">
        <p className="font-semibold text-slate-900">
          {item.patientName} <span className="font-normal text-slate-500">· {item.patientEmail}</span>
        </p>
        <p className="text-sm text-slate-600">{meds.map((m) => m.brandName).join(", ")}</p>
        {approved ? (
          <p className="text-xs text-slate-500">
            {item.doctorName} · Reg. {item.doctorRegNo} · written {item.prescribedOn}
          </p>
        ) : (
          <p className="text-xs text-slate-500">{item.rejectionReason}</p>
        )}
        {item.reviewerNote && <p className="text-xs text-slate-500">Note: {item.reviewerNote}</p>}
      </div>
      <div className="text-right text-xs text-slate-500">
        <p
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
            approved ? "bg-emerald-50 text-teal-800" : "bg-red-50 text-red-700"
          }`}
        >
          {approved ? <CircleCheck className="size-3.5" aria-hidden="true" /> : <CircleX className="size-3.5" aria-hidden="true" />}
          {approved ? "Approved" : "Rejected"}
        </p>
        <p className="mt-1">
          by {item.reviewerName}
          {item.reviewedAt && ` · ${formatDateTime(item.reviewedAt)}`}
        </p>
      </div>
    </article>
  );
}

function DashboardHeader({ user }: { user: SessionUser }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-teal-700 text-white">
            <Pill className="size-5" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block font-bold text-slate-900">SaltWise</span>
            <span className="block text-[11px] font-medium tracking-wide text-teal-700 uppercase">Pharmacist console</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <p className="hidden text-right text-sm sm:block">
            <span className="flex items-center justify-end gap-1 font-semibold text-slate-900">
              <ShieldCheck className="size-4 text-teal-700" aria-hidden="true" />
              {user.name}
            </span>
            {user.pharmacistRegNo && <span className="text-xs text-slate-500">Reg. {user.pharmacistRegNo}</span>}
          </p>
          <form action={signOut}>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}

function AccessDenied() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-4 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
        <ShieldCheck className="size-7" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-xl font-bold text-slate-900">Pharmacists only</h1>
      <p className="mt-1 text-sm text-slate-600">
        This area is for registered pharmacists reviewing prescriptions. Your account doesn&apos;t have access.
      </p>
      <Link href="/" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to the store
      </Link>
    </main>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 py-24 sm:px-6" aria-hidden="true">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
      <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
    </div>
  );
}

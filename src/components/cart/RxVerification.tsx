"use client";

import { useId, useMemo, useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  ExternalLink,
  FileText,
  LoaderCircle,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import type { CartLine, PrescriptionRecord, SessionUser } from "@/types";
import { prescriptionsResource, usePrescriptions } from "@/hooks/useAccountData";
import { rxCoverage, type RxLineStatus } from "@/lib/rx";
import { useSessionUser } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/ui/Toast";

const ACCEPT_ATTR = ".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf";
const MAX_PDF_BYTES = 4 * 1024 * 1024;
const MAX_IMAGE_INPUT_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_EDGE = 2000; // px — keeps handwriting legible for the pharmacist

const formatDate = (ms: number) =>
  new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function fileKind(file: File): "image" | "pdf" | null {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (["image/jpeg", "image/png"].includes(file.type) || /\.(jpe?g|png)$/.test(name)) return "image";
  return null;
}

/**
 * Validates the file and shrinks phone photos (often 4–8 MB) to a legible
 * ≤2000px JPEG so uploads stay fast and under hosting body-size limits.
 */
async function prepareUpload(file: File): Promise<File> {
  const kind = fileKind(file);
  if (!kind) throw new Error("Unsupported file. Please upload a JPG, PNG or PDF.");
  if (kind === "pdf") {
    if (file.size > MAX_PDF_BYTES) throw new Error("PDF is too large. The maximum size is 4 MB.");
    return file;
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) throw new Error("Image is too large. The maximum size is 25 MB.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("That image couldn't be read. Try a different photo or a PDF.");
  }
  const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser couldn't process this image.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("Your browser couldn't process this image.");
  const name = file.name.replace(/\.(png|jpe?g)$/i, "") + ".jpg";
  return new File([blob], name, { type: "image/jpeg" });
}

export function RxVerification({ rxLines }: { rxLines: CartLine[] }) {
  const user = useSessionUser();
  const headingId = useId(); // the cart renders twice (sidebar + mobile drawer)
  return (
    <section aria-labelledby={headingId} className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
      <div className="flex items-start gap-2">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <h3 id={headingId} className="text-sm font-semibold text-slate-900">
            Prescription verification
          </h3>
          <p className="text-xs text-slate-600">
            A registered pharmacist checks your prescription before prescription-only medicines are dispensed.
          </p>
        </div>
      </div>
      {user ? <SignedInRx user={user} rxLines={rxLines} /> : <SignedOutRx count={rxLines.length} />}
    </section>
  );
}

function SignedOutRx({ count }: { count: number }) {
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3.5">
      <p className="flex items-start gap-2 text-sm text-slate-700">
        <Lock className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
        <span>
          {count} item{count === 1 ? " needs" : "s need"} a prescription. Sign in to upload it securely — only
          you and our pharmacists can see it.
        </span>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          href="/login?next=/"
          className="rounded-xl bg-teal-700 px-3 py-2 text-center text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          Sign in
        </Link>
        <Link
          href="/signup?next=/"
          className="rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Create account
        </Link>
      </div>
    </div>
  );
}

function StatusIcon({ status }: { status: RxLineStatus | undefined }) {
  if (status?.state === "covered") return <CircleCheck className="mt-0.5 size-4 shrink-0 text-teal-700" aria-hidden="true" />;
  if (status?.state === "pending") return <Clock className="mt-0.5 size-4 shrink-0 text-sky-600" aria-hidden="true" />;
  return <CircleX className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />;
}

function statusText(status: RxLineStatus | undefined): string {
  if (status?.state === "covered") return "Verified by pharmacist";
  if (status?.state === "pending") return "Awaiting pharmacist review";
  return "Needs a prescription";
}

function SignedInRx({ user, rxLines }: { user: SessionUser; rxLines: CartLine[] }) {
  const { prescriptions, loading, error } = usePrescriptions(user.id);
  const notify = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const coverage = useMemo(() => rxCoverage(rxLines, prescriptions), [rxLines, prescriptions]);
  const uncovered = rxLines.filter((l) => coverage.get(l.medicineId)?.state === "uncovered");

  // Prescriptions worth showing: ones covering/pending for this cart, plus the latest rejection.
  const relevant = useMemo(() => {
    const map = new Map<string, PrescriptionRecord>();
    for (const status of coverage.values()) {
      if (status.state !== "uncovered") map.set(status.prescription.id, status.prescription);
      else if (status.rejected) map.set(status.rejected.id, status.rejected);
    }
    return [...map.values()].sort((a, b) => b.createdAt - a.createdAt);
  }, [coverage]);

  async function upload(source: { file: File } | { sample: true }) {
    setUploadError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.set("medicineIds", JSON.stringify(uncovered.map((l) => l.medicineId)));
      if ("sample" in source) form.set("sample", "1");
      else form.set("file", await prepareUpload(source.file));

      const res = await fetch("/api/prescriptions", { method: "POST", body: form });
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) throw new Error(body?.message ?? "Upload failed. Please try again.");

      await prescriptionsResource.refresh();
      notify("Prescription sent to the pharmacist for review");
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void upload({ file });
  }

  if (loading) {
    return (
      <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        Checking your prescriptions…
      </p>
    );
  }

  return (
    <div className="mt-3 space-y-3">
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-red-700">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <ul className="space-y-1.5" aria-label="Prescription status per medicine">
        {rxLines.map((line) => {
          const status = coverage.get(line.medicineId);
          return (
            <li key={line.medicineId} className="flex items-start gap-2 text-xs text-slate-700">
              <StatusIcon status={status} />
              <span>
                <span className="font-semibold">{line.medicine.brandName}</span> — {statusText(status)}
              </span>
            </li>
          );
        })}
      </ul>

      {relevant.map((p) => (
        <PrescriptionCard key={p.id} prescription={p} />
      ))}

      {uncovered.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-slate-700">
            Upload a prescription for: {uncovered.map((l) => l.medicine.brandName).join(", ")}
          </p>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={`rounded-xl border-2 border-dashed p-4 text-center transition ${
              dragOver ? "border-teal-600 bg-emerald-50" : "border-slate-300 bg-white"
            }`}
          >
            {uploading ? (
              <p className="flex items-center justify-center gap-2 py-3 text-sm text-slate-600">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Uploading securely…
              </p>
            ) : (
              <>
                <Upload className="mx-auto size-6 text-slate-400" aria-hidden="true" />
                <p className="mt-1.5 text-sm text-slate-700">
                  Drag & drop your prescription, or{" "}
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="font-semibold text-teal-700 underline underline-offset-2 hover:text-teal-900"
                  >
                    browse files
                  </button>
                </p>
                <p className="mt-0.5 text-xs text-slate-500">JPG, PNG or PDF · photos are resized automatically</p>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT_ATTR}
              className="sr-only"
              tabIndex={-1}
              aria-label="Upload prescription file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void upload({ file });
              }}
            />
          </div>

          {uploadError && (
            <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-red-700">
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {uploadError}
            </p>
          )}

          <button
            type="button"
            disabled={uploading}
            onClick={() => void upload({ sample: true })}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-700/30 bg-white px-3 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-emerald-50 disabled:opacity-60"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            Use Sample Rx
          </button>
          <p className="text-[11px] leading-snug text-slate-500">
            The sample is also sent to a pharmacist, who approves or rejects it like any other prescription.
          </p>
        </div>
      )}
    </div>
  );
}

function PrescriptionCard({ prescription: p }: { prescription: PrescriptionRecord }) {
  const fileUrl = `/api/prescriptions/${p.id}/file`;
  const isImage = p.isSample || p.mimeType.startsWith("image/");

  return (
    <div className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3">
      <a href={fileUrl} target="_blank" rel="noopener" className="shrink-0" aria-label={`Open ${p.fileName}`}>
        {isImage ? (
          <Image
            src={p.isSample ? "/sample-prescription.svg" : fileUrl}
            alt=""
            width={56}
            height={72}
            unoptimized
            className="h-[72px] w-14 rounded-md border border-slate-200 object-cover object-top"
          />
        ) : (
          <span className="grid h-[72px] w-14 place-items-center rounded-md border border-slate-200 bg-slate-50 text-slate-500">
            <FileText className="size-6" aria-hidden="true" />
          </span>
        )}
      </a>
      <div className="min-w-0 flex-1 text-xs">
        <p className="flex items-center gap-1 truncate text-sm font-semibold text-slate-900" title={p.fileName}>
          <span className="truncate">{p.isSample ? "Sample prescription" : p.fileName}</span>
          <a href={fileUrl} target="_blank" rel="noopener" className="shrink-0 text-slate-400 hover:text-slate-700">
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Open file</span>
          </a>
        </p>
        <p className="text-slate-500">Uploaded {formatDate(p.createdAt)}</p>

        {p.status === "pending" && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 font-semibold text-sky-700">
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            Awaiting pharmacist review
          </p>
        )}

        {p.status === "approved" && (
          <div className="mt-2 space-y-1">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-teal-800 ring-1 ring-teal-700/20">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Salt & Dosage Verified
            </p>
            <p className="text-slate-600">
              By {p.reviewerName ?? "pharmacist"}
              {p.reviewerRegNo && ` (Reg. ${p.reviewerRegNo})`}
              {p.validUntil && ` · valid till ${formatDate(p.validUntil)}`}
            </p>
            {p.doctorName && (
              <p className="text-slate-500">
                Prescribed by {p.doctorName}
                {p.doctorRegNo && ` · Reg. ${p.doctorRegNo}`}
              </p>
            )}
          </div>
        )}

        {p.status === "rejected" && (
          <div className="mt-2 space-y-1">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 font-semibold text-red-700 ring-1 ring-red-200">
              <CircleX className="size-3.5" aria-hidden="true" />
              Not approved
            </p>
            <p className="text-slate-700">{p.rejectionReason}</p>
            {p.reviewerNote && <p className="text-slate-500">&ldquo;{p.reviewerNote}&rdquo;</p>}
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import {
  CircleAlert,
  CircleCheck,
  FileText,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { CartLine, Prescription } from "@/types";
import { usePrescriptions } from "@/hooks/useStores";
import {
  addPrescription,
  deletePrescription,
  markPrescriptionVerified,
  setActivePrescription,
} from "@/lib/stores";
import { generateId } from "@/lib/order";

const ACCEPT_ATTR = ".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf";
const MAX_BYTES = 10 * 1024 * 1024;
const VERIFY_DELAY_MS = 1600;

function fileKind(file: File): "image" | "pdf" | null {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (["image/jpeg", "image/png"].includes(file.type) || /\.(jpe?g|png)$/.test(name)) return "image";
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Downscale an image to a small JPEG data URL so it fits in localStorage. */
async function makeThumbnail(file: File): Promise<string | undefined> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.75);
  } catch {
    return undefined;
  }
}

function Thumbnail({ prescription, large = false }: { prescription: Prescription; large?: boolean }) {
  if (prescription.previewUrl) {
    return (
      <Image
        src={prescription.previewUrl}
        alt={`Preview of ${prescription.fileName}`}
        width={large ? 600 : 64}
        height={large ? 780 : 84}
        unoptimized
        className={
          large
            ? "h-auto w-full rounded-lg border border-slate-200"
            : "h-[84px] w-16 rounded-md border border-slate-200 object-cover object-top"
        }
      />
    );
  }
  return (
    <span className="grid h-[84px] w-16 shrink-0 place-items-center rounded-md border border-slate-200 bg-slate-50 text-slate-500">
      <FileText className="size-7" aria-hidden="true" />
      <span className="sr-only">PDF document</span>
    </span>
  );
}

export function PrescriptionUpload({ rxLines }: { rxLines: CartLine[] }) {
  const { saved, active } = usePrescriptions();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Simulated pharmacist check: flips "verifying" to "verified" after a short delay.
  const activeId = active?.id;
  const activeStatus = active?.status;
  useEffect(() => {
    if (!activeId || activeStatus !== "verifying") return;
    const timer = window.setTimeout(() => markPrescriptionVerified(activeId), VERIFY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [activeId, activeStatus]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    const kind = fileKind(file);
    if (!kind) {
      setError("Unsupported file. Please upload a JPG, PNG or PDF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`File is ${formatBytes(file.size)}. The maximum size is 10 MB.`);
      return;
    }
    setProcessing(true);
    const previewUrl = kind === "image" ? await makeThumbnail(file) : undefined;
    setProcessing(false);
    setShowPreview(false);
    addPrescription({
      id: generateId("rx"),
      fileName: file.name,
      fileType: kind === "pdf" ? "application/pdf" : file.type || "image/jpeg",
      fileSize: file.size,
      uploadedAt: new Date().toISOString(),
      previewUrl,
      isSample: false,
      status: "verifying",
    });
  }

  function attachSample() {
    setError(null);
    setShowPreview(false);
    addPrescription({
      id: generateId("rx-sample"),
      fileName: "sample-prescription-dr-rao.svg",
      fileType: "image/svg+xml",
      fileSize: 4096,
      uploadedAt: new Date().toISOString(),
      previewUrl: "/sample-prescription.svg",
      isSample: true,
      status: "verifying",
    });
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    void handleFile(event.dataTransfer.files?.[0]);
  }

  const otherSaved = saved.filter((p) => p.id !== active?.id);

  return (
    <section aria-labelledby="rx-heading" className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
      <div className="flex items-start gap-2">
        <FileText className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden="true" />
        <div>
          <h3 id="rx-heading" className="text-sm font-semibold text-slate-900">
            Prescription required
          </h3>
          <p className="text-xs text-slate-600">
            {rxLines.length} item{rxLines.length === 1 ? "" : "s"} in your cart need{rxLines.length === 1 ? "s" : ""}{" "}
            a valid prescription before checkout.
          </p>
        </div>
      </div>

      {active ? (
        <div className="mt-3 space-y-3">
          <div className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              disabled={!active.previewUrl}
              aria-label={showPreview ? "Hide preview" : "Show larger preview"}
              className="shrink-0 rounded-md focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none disabled:cursor-default"
            >
              <Thumbnail prescription={active} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900" title={active.fileName}>
                {active.fileName}
              </p>
              <p className="text-xs text-slate-500">
                {active.isSample ? "Sample prescription" : formatBytes(active.fileSize)} · uploaded{" "}
                {new Date(active.uploadedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </p>
              {active.status === "verifying" ? (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                  Verifying salt & dosage…
                </p>
              ) : (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-700/20">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Salt & Dosage Verified
                </p>
              )}
              <div className="mt-2 flex gap-3 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setActivePrescription(null)}
                  className="text-slate-600 underline underline-offset-2 hover:text-slate-900"
                >
                  Use a different prescription
                </button>
              </div>
            </div>
          </div>

          {showPreview && active.previewUrl && <Thumbnail prescription={active} large />}

          {active.status === "verified" && (
            <ul className="space-y-1.5" aria-label="Verified medicines">
              {rxLines.map((line) => (
                <li key={line.medicineId} className="flex items-start gap-2 text-xs text-slate-700">
                  <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>
                    <span className="font-semibold">{line.medicine.brandName}</span> —{" "}
                    {line.medicine.saltComposition}
                    {line.variant === "generic" && (
                      <span className="text-teal-700"> · generic substitution approved</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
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
            {processing ? (
              <p className="flex items-center justify-center gap-2 py-3 text-sm text-slate-600">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Reading file…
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
                <p className="mt-0.5 text-xs text-slate-500">JPG, PNG or PDF · up to 10 MB</p>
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
                void handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          {error && (
            <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-red-700">
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={attachSample}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-700/30 bg-white px-3 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-emerald-50"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            Use Sample Rx
          </button>

          {otherSaved.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500">Or use a saved prescription:</p>
              <ul className="mt-1.5 space-y-1.5">
                {otherSaved.map((p) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActivePrescription(p.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs text-slate-700 transition hover:border-teal-600"
                    >
                      <FileText className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate font-medium">{p.fileName}</span>
                      <span className="ml-auto shrink-0 text-slate-400">
                        {new Date(p.uploadedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePrescription(p.id)}
                      aria-label={`Delete saved prescription ${p.fileName}`}
                      className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

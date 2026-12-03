"use client";

import { useActionState, useState } from "react";
import { CircleAlert, CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import { reviewPrescriptionAction, type ReviewState } from "@/app/actions/pharmacist";
import { REJECTION_REASONS } from "@/lib/rx";

export interface RequestedMedicine {
  id: string;
  brandName: string;
  saltComposition: string;
  packSize: string;
}

const input =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-600/15";

export function ReviewForm({ prescriptionId, medicines }: { prescriptionId: string; medicines: RequestedMedicine[] }) {
  const [state, formAction, pending] = useActionState<ReviewState, FormData>(reviewPrescriptionAction, {});
  const [mode, setMode] = useState<"approve" | "reject">("approve");
  // Controlled fields: React resets uncontrolled inputs after each action, which would
  // wipe what the pharmacist typed whenever the server returns a validation error.
  const [approvedIds, setApprovedIds] = useState(() => medicines.map((m) => m.id));
  const [doctorName, setDoctorName] = useState("");
  const [doctorRegNo, setDoctorRegNo] = useState("");
  const [prescribedOn, setPrescribedOn] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  if (state.done) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-teal-900">
        <CircleCheck className="size-4" aria-hidden="true" />
        Prescription {state.done}. The patient&apos;s cart updates automatically.
      </p>
    );
  }

  return (
    <form action={formAction} noValidate className="space-y-4">
      <input type="hidden" name="prescriptionId" value={prescriptionId} />

      <div role="tablist" aria-label="Decision" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        {(["approve", "reject"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
              mode === m
                ? m === "approve"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "bg-white text-red-700 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {m === "approve" ? "Approve" : "Reject"}
          </button>
        ))}
      </div>

      {mode === "approve" ? (
        <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold text-slate-800">Medicines found on the prescription</legend>
            <div className="space-y-1.5">
              {medicines.map((m) => (
                <label
                  key={m.id}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm hover:border-teal-600/50"
                >
                  <input
                    type="checkbox"
                    name="approvedMedicineIds"
                    value={m.id}
                    checked={approvedIds.includes(m.id)}
                    onChange={(e) =>
                      setApprovedIds((ids) => (e.target.checked ? [...ids, m.id] : ids.filter((id) => id !== m.id)))
                    }
                    className="mt-0.5 size-4 accent-teal-700"
                  />
                  <span>
                    <span className="font-semibold text-slate-900">{m.brandName}</span>
                    <span className="block text-xs text-slate-500">
                      {m.saltComposition} · {m.packSize}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Approval covers the same salt and strength, so the patient may receive the identical generic.
            </p>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Doctor&apos;s name</span>
              <input
                name="doctorName"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="Dr. A. Rao"
                className={input}
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Doctor&apos;s reg. no.</span>
              <input
                name="doctorRegNo"
                value={doctorRegNo}
                onChange={(e) => setDoctorRegNo(e.target.value)}
                placeholder="e.g. MMC-2011/04/1234"
                className={input}
              />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="mb-1 block font-medium text-slate-700">Date on prescription</span>
              <input
                name="prescribedOn"
                type="date"
                max={today}
                value={prescribedOn}
                onChange={(e) => setPrescribedOn(e.target.value)}
                className={input}
              />
            </label>
          </div>
        </>
      ) : (
        <label className="block text-sm">
          <span className="mb-1 block font-semibold text-slate-800">Reason</span>
          <select name="rejectionReason" value={reason} onChange={(e) => setReason(e.target.value)} className={input}>
            <option value="" disabled>
              Choose a reason…
            </option>
            {REJECTION_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-slate-700">
          Note to patient <span className="font-normal text-slate-400">(optional)</span>
        </span>
        <textarea
          name="note"
          rows={2}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={`${input} resize-none`}
        />
      </label>

      {state.error && (
        <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-red-700">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {state.error}
        </p>
      )}

      <button
        type="submit"
        name="decision"
        value={mode}
        disabled={pending}
        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-70 ${
          mode === "approve" ? "bg-teal-700 hover:bg-teal-800" : "bg-red-600 hover:bg-red-700"
        }`}
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : mode === "approve" ? (
          <CircleCheck className="size-4" aria-hidden="true" />
        ) : (
          <CircleX className="size-4" aria-hidden="true" />
        )}
        {mode === "approve" ? "Approve prescription" : "Reject prescription"}
      </button>
    </form>
  );
}

"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { getRequestedMedicineIds, reviewPrescription, type ReviewDecision } from "@/server/prescriptions";
import { REJECTION_REASONS, RX_VALIDITY_MS } from "@/lib/rx";

export interface ReviewState {
  error?: string;
  done?: "approved" | "rejected";
}

const DAY_MS = 24 * 60 * 60 * 1000;
const REG_NO_RE = /^[A-Za-z0-9][A-Za-z0-9/.\- ]{2,39}$/;

function text(form: FormData, key: string, max: number): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function reviewPrescriptionAction(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "pharmacist") {
    return { error: "Only signed-in pharmacists can review prescriptions." };
  }

  const id = text(form, "prescriptionId", 64);
  const current = await getRequestedMedicineIds(id);
  if (!current) return { error: "Prescription not found." };
  if (current.status !== "pending") return { error: "This prescription has already been reviewed." };

  const decision = form.get("decision");
  const note = text(form, "note", 500) || null;
  let review: ReviewDecision;

  if (decision === "approve") {
    const approvedMedicineIds = form
      .getAll("approvedMedicineIds")
      .filter((v): v is string => typeof v === "string" && current.ids.includes(v));
    if (approvedMedicineIds.length === 0) {
      return { error: "Tick at least one medicine that appears on the prescription." };
    }

    const doctorName = text(form, "doctorName", 80);
    if (doctorName.length < 3) return { error: "Enter the prescribing doctor's name as written on the prescription." };

    const doctorRegNo = text(form, "doctorRegNo", 40);
    if (!REG_NO_RE.test(doctorRegNo)) {
      return { error: "Enter the doctor's medical registration number as written on the prescription." };
    }

    const prescribedOn = text(form, "prescribedOn", 10);
    const writtenAt = /^\d{4}-\d{2}-\d{2}$/.test(prescribedOn) ? Date.parse(`${prescribedOn}T00:00:00Z`) : NaN;
    if (Number.isNaN(writtenAt)) return { error: "Enter the date the prescription was written." };
    if (writtenAt > Date.now() + DAY_MS) return { error: "The prescription date can't be in the future." };

    const validUntil = writtenAt + RX_VALIDITY_MS + DAY_MS;
    if (validUntil < Date.now()) {
      return { error: "This prescription is more than 6 months old — reject it as expired instead." };
    }

    review = { decision: "approve", approvedMedicineIds, doctorName, doctorRegNo, prescribedOn, validUntil, note };
  } else if (decision === "reject") {
    const rejectionReason = text(form, "rejectionReason", 120);
    if (!(REJECTION_REASONS as readonly string[]).includes(rejectionReason)) {
      return { error: "Choose a reason for rejecting this prescription." };
    }
    if (rejectionReason === "Other" && !note) return { error: "Add a note explaining why it was rejected." };
    review = { decision: "reject", rejectionReason, note };
  } else {
    return { error: "Choose whether to approve or reject." };
  }

  const saved = await reviewPrescription(id, user.id, review);
  if (!saved) return { error: "Another pharmacist reviewed this prescription first." };

  refresh();
  return { done: review.decision === "approve" ? "approved" : "rejected" };
}

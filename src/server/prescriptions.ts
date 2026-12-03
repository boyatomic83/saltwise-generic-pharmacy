import "server-only";
import { randomUUID } from "node:crypto";
import type { Row } from "@libsql/client";
import type { PrescriptionRecord, PrescriptionStatus } from "@/types";
import { db } from "@/server/db";

const RECORD_COLUMNS = `
  p.id, p.file_name, p.mime_type, p.file_size, p.is_sample, p.requested_medicine_ids, p.status,
  p.approved_medicine_ids, p.rejection_reason, p.reviewer_note, p.doctor_name, p.doctor_reg_no,
  p.prescribed_on, p.valid_until, p.reviewed_at, p.created_at,
  r.name AS reviewer_name, r.pharmacist_reg_no AS reviewer_reg_no`;

function parseIds(value: unknown): string[] {
  if (typeof value !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

const str = (v: unknown) => (v === null || v === undefined ? null : String(v));
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

function toRecord(row: Row): PrescriptionRecord {
  return {
    id: String(row.id),
    fileName: String(row.file_name),
    mimeType: String(row.mime_type),
    fileSize: Number(row.file_size),
    isSample: Number(row.is_sample) === 1,
    requestedMedicineIds: parseIds(row.requested_medicine_ids),
    status: row.status as PrescriptionStatus,
    approvedMedicineIds: parseIds(row.approved_medicine_ids),
    rejectionReason: str(row.rejection_reason),
    reviewerNote: str(row.reviewer_note),
    doctorName: str(row.doctor_name),
    doctorRegNo: str(row.doctor_reg_no),
    prescribedOn: str(row.prescribed_on),
    validUntil: num(row.valid_until),
    reviewedAt: num(row.reviewed_at),
    reviewerName: str(row.reviewer_name),
    reviewerRegNo: str(row.reviewer_reg_no),
    createdAt: Number(row.created_at),
  };
}

export async function listPrescriptionsForUser(userId: string): Promise<PrescriptionRecord[]> {
  const result = await (await db()).execute({
    sql: `SELECT ${RECORD_COLUMNS}
            FROM prescriptions p LEFT JOIN users r ON r.id = p.reviewed_by
           WHERE p.user_id = ?
           ORDER BY p.created_at DESC
           LIMIT 30`,
    args: [userId],
  });
  return result.rows.map(toRecord);
}

export async function countPendingForUser(userId: string): Promise<number> {
  const result = await (await db()).execute({
    sql: "SELECT COUNT(*) AS n FROM prescriptions WHERE user_id = ? AND status = 'pending'",
    args: [userId],
  });
  return Number(result.rows[0]?.n ?? 0);
}

export async function createPrescription(input: {
  userId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  data: Uint8Array | null;
  isSample: boolean;
  requestedMedicineIds: string[];
}): Promise<string> {
  const id = randomUUID();
  await (await db()).execute({
    sql: `INSERT INTO prescriptions
            (id, user_id, file_name, mime_type, file_size, file_data, is_sample, requested_medicine_ids, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    args: [
      id,
      input.userId,
      input.fileName,
      input.mimeType,
      input.fileSize,
      input.data,
      input.isSample ? 1 : 0,
      JSON.stringify(input.requestedMedicineIds),
      Date.now(),
    ],
  });
  return id;
}

export async function getPrescriptionFile(id: string) {
  const result = await (await db()).execute({
    sql: "SELECT user_id, file_name, mime_type, file_data, is_sample FROM prescriptions WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0];
  if (!row) return null;
  return {
    userId: String(row.user_id),
    fileName: String(row.file_name),
    mimeType: String(row.mime_type),
    isSample: Number(row.is_sample) === 1,
    data: row.file_data instanceof ArrayBuffer ? row.file_data : null,
  };
}

/* ------------------------------------------------------- pharmacist side */

export interface ReviewQueueItem extends PrescriptionRecord {
  patientName: string;
  patientEmail: string;
}

export async function listForReview(view: "pending" | "reviewed"): Promise<ReviewQueueItem[]> {
  const result = await (await db()).execute(
    view === "pending"
      ? `SELECT ${RECORD_COLUMNS}, u.name AS patient_name, u.email AS patient_email
           FROM prescriptions p JOIN users u ON u.id = p.user_id LEFT JOIN users r ON r.id = p.reviewed_by
          WHERE p.status = 'pending'
          ORDER BY p.created_at ASC
          LIMIT 50`
      : `SELECT ${RECORD_COLUMNS}, u.name AS patient_name, u.email AS patient_email
           FROM prescriptions p JOIN users u ON u.id = p.user_id LEFT JOIN users r ON r.id = p.reviewed_by
          WHERE p.status != 'pending'
          ORDER BY p.reviewed_at DESC
          LIMIT 50`,
  );
  return result.rows.map((row) => ({
    ...toRecord(row),
    patientName: String(row.patient_name),
    patientEmail: String(row.patient_email),
  }));
}

export async function countPending(): Promise<number> {
  const result = await (await db()).execute("SELECT COUNT(*) AS n FROM prescriptions WHERE status = 'pending'");
  return Number(result.rows[0]?.n ?? 0);
}

export async function getRequestedMedicineIds(id: string): Promise<{ status: PrescriptionStatus; ids: string[] } | null> {
  const result = await (await db()).execute({
    sql: "SELECT status, requested_medicine_ids FROM prescriptions WHERE id = ?",
    args: [id],
  });
  const row = result.rows[0];
  return row ? { status: row.status as PrescriptionStatus, ids: parseIds(row.requested_medicine_ids) } : null;
}

export type ReviewDecision =
  | {
      decision: "approve";
      approvedMedicineIds: string[];
      doctorName: string;
      doctorRegNo: string;
      prescribedOn: string;
      validUntil: number;
      note: string | null;
    }
  | { decision: "reject"; rejectionReason: string; note: string | null };

/** Records a pharmacist's decision. Returns false if someone else already reviewed it. */
export async function reviewPrescription(id: string, reviewerId: string, review: ReviewDecision): Promise<boolean> {
  const now = Date.now();
  const client = await db();
  const result =
    review.decision === "approve"
      ? await client.execute({
          sql: `UPDATE prescriptions
                   SET status = 'approved', approved_medicine_ids = ?, doctor_name = ?, doctor_reg_no = ?,
                       prescribed_on = ?, valid_until = ?, reviewer_note = ?, reviewed_by = ?, reviewed_at = ?
                 WHERE id = ? AND status = 'pending'`,
          args: [
            JSON.stringify(review.approvedMedicineIds),
            review.doctorName,
            review.doctorRegNo,
            review.prescribedOn,
            review.validUntil,
            review.note,
            reviewerId,
            now,
            id,
          ],
        })
      : await client.execute({
          sql: `UPDATE prescriptions
                   SET status = 'rejected', rejection_reason = ?, reviewer_note = ?, reviewed_by = ?, reviewed_at = ?
                 WHERE id = ? AND status = 'pending'`,
          args: [review.rejectionReason, review.note, reviewerId, now, id],
        });
  return result.rowsAffected === 1;
}

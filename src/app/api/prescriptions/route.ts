import { getCurrentUser } from "@/server/auth/session";
import { MAX_UPLOAD_BYTES, detectFileType, sanitizeFileName } from "@/server/files";
import { isSameOrigin, json, jsonError } from "@/server/http";
import { countPendingForUser, createPrescription, listPrescriptionsForUser } from "@/server/prescriptions";
import { getMedicine } from "@/lib/medicines";

const MAX_PENDING_PER_USER = 5;

/** The signed-in user's prescriptions (newest first). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "UNAUTHENTICATED", "Sign in to view your prescriptions");
  return json({ prescriptions: await listPrescriptionsForUser(user.id) });
}

/**
 * Upload a prescription for pharmacist review.
 * multipart/form-data: file (JPG/PNG/PDF) or sample=1, and medicineIds (JSON array).
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError(403, "BAD_ORIGIN", "Cross-site request blocked");

  const user = await getCurrentUser();
  if (!user) return jsonError(401, "UNAUTHENTICATED", "Sign in to upload a prescription");

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_UPLOAD_BYTES + 64 * 1024) {
    return jsonError(413, "TOO_LARGE", "File is too large. The maximum size is 5 MB.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "BAD_REQUEST", "Expected a multipart form upload");
  }

  // Which prescription-only medicines this upload should cover
  let requested: unknown;
  try {
    requested = JSON.parse(String(form.get("medicineIds") ?? "[]"));
  } catch {
    requested = [];
  }
  const medicineIds = Array.isArray(requested)
    ? [...new Set(requested.filter((id): id is string => typeof id === "string" && !!getMedicine(id)?.requiresPrescription))]
    : [];
  if (medicineIds.length === 0 || medicineIds.length > 40) {
    return jsonError(400, "NO_MEDICINES", "Tell us which prescription medicines this covers");
  }

  if ((await countPendingForUser(user.id)) >= MAX_PENDING_PER_USER) {
    return jsonError(429, "TOO_MANY_PENDING", "You already have several prescriptions awaiting review. Please wait for the pharmacist.");
  }

  if (form.get("sample") === "1") {
    const id = await createPrescription({
      userId: user.id,
      fileName: "sample-prescription.svg",
      mimeType: "image/svg+xml",
      fileSize: 0,
      data: null,
      isSample: true,
      requestedMedicineIds: medicineIds,
    });
    return json({ id }, 201);
  }

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return jsonError(400, "NO_FILE", "Choose a prescription file to upload");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return jsonError(413, "TOO_LARGE", "File is too large. The maximum size is 5 MB.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectFileType(bytes);
  if (!mimeType) {
    return jsonError(415, "UNSUPPORTED_TYPE", "Unsupported file. Please upload a JPG, PNG or PDF.");
  }

  const id = await createPrescription({
    userId: user.id,
    fileName: sanitizeFileName(file.name, mimeType),
    mimeType,
    fileSize: bytes.byteLength,
    data: bytes,
    isSample: false,
    requestedMedicineIds: medicineIds,
  });
  return json({ id }, 201);
}

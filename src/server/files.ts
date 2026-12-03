import "server-only";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type AllowedMimeType = "image/jpeg" | "image/png" | "application/pdf";

/**
 * Identify the file from its first bytes. The browser-supplied MIME type and
 * file extension are never trusted — a renamed HTML/SVG file is rejected here.
 */
export function detectFileType(bytes: Uint8Array): AllowedMimeType | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf"; // %PDF-
  return null;
}

/** Strip path parts and control characters; keep it short. */
export function sanitizeFileName(name: string, mimeType: AllowedMimeType): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f"<>|*?:]/g, "").trim().slice(-120);
  if (cleaned) return cleaned;
  return mimeType === "application/pdf" ? "prescription.pdf" : "prescription.jpg";
}

export function contentDisposition(fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  return `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

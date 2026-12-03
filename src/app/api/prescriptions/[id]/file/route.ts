import { getCurrentUser } from "@/server/auth/session";
import { contentDisposition } from "@/server/files";
import { jsonError } from "@/server/http";
import { getPrescriptionFile } from "@/server/prescriptions";

/** Streams a prescription file to its owner or to a pharmacist — nobody else. */
export async function GET(request: Request, ctx: RouteContext<"/api/prescriptions/[id]/file">) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "UNAUTHENTICATED", "Sign in to view this prescription");

  const { id } = await ctx.params;
  const file = await getPrescriptionFile(id);
  // Same 404 for "doesn't exist" and "not yours", so IDs can't be probed.
  if (!file || (file.userId !== user.id && user.role !== "pharmacist")) {
    return jsonError(404, "NOT_FOUND", "Prescription not found");
  }

  if (file.isSample) {
    return Response.redirect(new URL("/sample-prescription.svg", request.url), 302);
  }
  if (!file.data) return jsonError(404, "NOT_FOUND", "Prescription file missing");

  return new Response(file.data, {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": contentDisposition(file.fileName),
      "Content-Length": String(file.data.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

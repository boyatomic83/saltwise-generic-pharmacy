import "server-only";
import { trustedHosts } from "./trusted-hosts";

const TRUSTED_HOSTS = new Set(trustedHosts());

export function jsonError(status: number, error: string, message: string, extra?: Record<string, unknown>) {
  return Response.json({ error, message, ...extra }, { status, headers: { "Cache-Control": "no-store" } });
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * CSRF defence in depth for state-changing API calls. The session cookie is
 * SameSite=Lax (so cross-site POSTs don't carry it anyway); this additionally
 * rejects any browser request whose Origin isn't the host it was sent to, or a
 * trusted proxy host (see trusted-hosts.ts — e.g. GitHub Codespaces).
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients; they still need a valid session cookie

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const serverHosts = [request.headers.get("x-forwarded-host"), request.headers.get("host")]
    .filter((h): h is string => Boolean(h))
    .map((h) => h.split(",")[0]!.trim().toLowerCase());

  return serverHosts.includes(originHost) || TRUSTED_HOSTS.has(originHost);
}

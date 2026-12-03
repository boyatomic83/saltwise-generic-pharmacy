import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import type { SessionUser, UserRole } from "@/types";
import { db } from "@/server/db";

export const SESSION_COOKIE = "sw_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Only a hash of the token is stored, so a leaked database can't be used to hijack sessions. */
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function secureCookies(): boolean {
  if (process.env.COOKIE_SECURE === "false") return false;
  return process.env.NODE_ENV === "production";
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const client = await db();

  await client.batch(
    [
      { sql: "DELETE FROM sessions WHERE expires_at < ?", args: [now] },
      {
        sql: "INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        args: [hashToken(token), userId, expiresAt, now],
      },
    ],
    "write",
  );

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: secureCookies(),
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function deleteSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await (await db()).execute({ sql: "DELETE FROM sessions WHERE id = ?", args: [hashToken(token)] });
  }
  store.delete(SESSION_COOKIE);
}

/** The signed-in user for this request, or null. Deduplicated per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 128) return null;

  const result = await (await db()).execute({
    sql: `SELECT u.id, u.email, u.name, u.role, u.pharmacist_reg_no, s.expires_at
            FROM sessions s JOIN users u ON u.id = s.user_id
           WHERE s.id = ?`,
    args: [hashToken(token)],
  });
  const row = result.rows[0];
  if (!row || Number(row.expires_at) < Date.now()) return null;

  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    role: row.role as UserRole,
    pharmacistRegNo: row.pharmacist_reg_no === null ? null : String(row.pharmacist_reg_no),
  };
});

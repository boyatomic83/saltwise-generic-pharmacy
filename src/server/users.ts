import "server-only";
import { randomUUID } from "node:crypto";
import type { UserRole } from "@/types";
import { db } from "@/server/db";
import { hashPassword } from "@/server/auth/password";

export const MAX_LOGIN_FAILURES = 5;
export const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;

export interface UserRow {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const result = await (await db()).execute({
    sql: "SELECT id, email, name, password_hash, role FROM users WHERE email = ?",
    args: [normalizeEmail(email)],
  });
  const row = result.rows[0];
  if (!row) return null;
  return {
    id: String(row.id),
    email: String(row.email),
    name: String(row.name),
    passwordHash: String(row.password_hash),
    role: row.role as UserRole,
  };
}

export class EmailTakenError extends Error {}

export async function createUser(input: {
  email: string;
  name: string;
  password: string;
  role?: UserRole;
  pharmacistRegNo?: string | null;
}): Promise<string> {
  const id = randomUUID();
  const passwordHash = await hashPassword(input.password);
  try {
    await (await db()).execute({
      sql: `INSERT INTO users (id, email, name, password_hash, role, pharmacist_reg_no, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        normalizeEmail(input.email),
        input.name.trim(),
        passwordHash,
        input.role ?? "customer",
        input.pharmacistRegNo ?? null,
        Date.now(),
      ],
    });
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed: users\.email/.test(error.message)) {
      throw new EmailTakenError("An account with this email already exists");
    }
    throw error;
  }
  return id;
}

/** Updates an existing account to pharmacist (used by the create-pharmacist script). */
export async function promoteToPharmacist(email: string, regNo: string, password?: string): Promise<boolean> {
  const client = await db();
  const args: (string | null)[] = [regNo];
  let sql = "UPDATE users SET role = 'pharmacist', pharmacist_reg_no = ?";
  if (password) {
    sql += ", password_hash = ?";
    args.push(await hashPassword(password));
  }
  sql += " WHERE email = ?";
  args.push(normalizeEmail(email));
  const result = await client.execute({ sql, args });
  return result.rowsAffected > 0;
}

/* --------------------------------------------- brute-force protection */

export async function isLockedOut(email: string): Promise<boolean> {
  const result = await (await db()).execute({
    sql: "SELECT COUNT(*) AS n FROM login_failures WHERE email = ? AND attempted_at > ?",
    args: [normalizeEmail(email), Date.now() - LOGIN_LOCKOUT_MS],
  });
  return Number(result.rows[0]?.n ?? 0) >= MAX_LOGIN_FAILURES;
}

export async function recordLoginFailure(email: string): Promise<void> {
  const now = Date.now();
  await (await db()).batch(
    [
      { sql: "DELETE FROM login_failures WHERE attempted_at < ?", args: [now - LOGIN_LOCKOUT_MS] },
      { sql: "INSERT INTO login_failures (email, attempted_at) VALUES (?, ?)", args: [normalizeEmail(email), now] },
    ],
    "write",
  );
}

export async function clearLoginFailures(email: string): Promise<void> {
  await (await db()).execute({
    sql: "DELETE FROM login_failures WHERE email = ?",
    args: [normalizeEmail(email)],
  });
}

import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";

/**
 * SQLite via libSQL.
 * - Locally (default): a file at ./data/saltwise.db — zero setup.
 * - Hosted: set DATABASE_URL (e.g. libsql://<db>.turso.io) and DATABASE_AUTH_TOKEN,
 *   or TURSO_DATABASE_URL / TURSO_AUTH_TOKEN (set automatically by Vercel's Turso integration).
 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id                TEXT PRIMARY KEY,
  email             TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  password_hash     TEXT NOT NULL,
  role              TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'pharmacist')),
  pharmacist_reg_no TEXT,
  created_at        INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,          -- SHA-256 of the cookie token, never the token itself
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS login_failures (
  email        TEXT NOT NULL,
  attempted_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_failures_idx ON login_failures(email, attempted_at);

CREATE TABLE IF NOT EXISTS prescriptions (
  id                     TEXT PRIMARY KEY,
  user_id                TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_name              TEXT NOT NULL,
  mime_type              TEXT NOT NULL,
  file_size              INTEGER NOT NULL,
  file_data              BLOB,              -- NULL for the built-in sample prescription
  is_sample              INTEGER NOT NULL DEFAULT 0,
  requested_medicine_ids TEXT NOT NULL,     -- JSON array
  status                 TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_medicine_ids  TEXT,              -- JSON array
  rejection_reason       TEXT,
  reviewer_note          TEXT,
  doctor_name            TEXT,
  doctor_reg_no          TEXT,
  prescribed_on          TEXT,              -- YYYY-MM-DD as written on the prescription
  valid_until            INTEGER,
  reviewed_by            TEXT REFERENCES users(id),
  reviewed_at            INTEGER,
  created_at             INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS prescriptions_user_idx ON prescriptions(user_id, created_at);
CREATE INDEX IF NOT EXISTS prescriptions_status_idx ON prescriptions(status, created_at);

CREATE TABLE IF NOT EXISTS orders (
  id               TEXT PRIMARY KEY,
  user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status           TEXT NOT NULL DEFAULT 'placed',
  data             TEXT NOT NULL,           -- full order snapshot (JSON)
  net_payable      REAL NOT NULL,
  total_saved      REAL NOT NULL,
  created_at       INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id, created_at);
`;

function resolveConfig() {
  // DATABASE_* for any libSQL host; TURSO_* is what Vercel's Turso integration sets.
  const url = process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL;
  const authToken = process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN;
  if (url) return { url, authToken };

  if (process.env.VERCEL) {
    throw new Error(
      "No database configured. Vercel has no persistent disk — add a Turso database " +
        "(Vercel → Storage → Turso, which sets TURSO_DATABASE_URL and TURSO_AUTH_TOKEN), then redeploy.",
    );
  }

  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  return { url: `file:${path.join(dir, "saltwise.db")}` };
}

interface DbHandle {
  client: Client;
  ready: Promise<void>;
}

// Survive hot reloads in development without opening a new connection each time.
const globalForDb = globalThis as typeof globalThis & { __saltwiseDb?: DbHandle };

function connect(): DbHandle {
  const client = createClient(resolveConfig());
  const ready = client.executeMultiple(SCHEMA);
  ready.catch(() => {
    globalForDb.__saltwiseDb = undefined; // allow a retry on the next request
  });
  return { client, ready };
}

export async function db(): Promise<Client> {
  globalForDb.__saltwiseDb ??= connect();
  await globalForDb.__saltwiseDb.ready;
  return globalForDb.__saltwiseDb.client;
}

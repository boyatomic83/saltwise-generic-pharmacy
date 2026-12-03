"use client";

import { createContext, use, useContext, type ReactNode } from "react";
import type { SessionUser } from "@/types";

const AuthContext = createContext<Promise<SessionUser | null> | null>(null);

/**
 * Receives the (unawaited) session lookup from the server. Components that need
 * the user call useSessionUser() inside a <Suspense> boundary, so the rest of the
 * page can be prerendered and streamed immediately.
 */
export function AuthProvider({ userPromise, children }: { userPromise: Promise<SessionUser | null>; children: ReactNode }) {
  return <AuthContext value={userPromise}>{children}</AuthContext>;
}

export function useSessionUser(): SessionUser | null {
  const promise = useContext(AuthContext);
  return promise ? use(promise) : null;
}

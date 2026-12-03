"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-fetches the dashboard periodically so new uploads appear without a manual reload. */
export function AutoRefresh({ intervalMs = 15000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => {
      // Don't yank the page while a pharmacist is typing into a review form.
      const active = document.activeElement;
      const editing = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement;
      if (document.visibilityState === "visible" && !editing) router.refresh();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [router, intervalMs]);
  return null;
}

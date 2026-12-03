"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  /** id of the element that labels the dialog */
  labelledBy: string;
  /** When false, Escape and backdrop clicks are ignored (e.g. while submitting). */
  dismissible?: boolean;
  children: ReactNode;
}

/** Locks body scroll, handles Escape, and moves focus into the dialog while open. */
function useOverlayBehaviour(open: boolean, dismissible: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && dismissible) onClose();
  });

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [open]);

  return ref;
}

/** Centered dialog on desktop, bottom sheet on mobile. */
export function Modal({ open, onClose, labelledBy, dismissible = true, children }: OverlayProps) {
  const ref = useOverlayBehaviour(open, dismissible, onClose);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="animate-fade-in absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="animate-slide-up relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:max-w-lg sm:rounded-3xl"
      >
        {children}
      </div>
    </div>
  );
}

/** Full-height slide-over from the right (used for the mobile cart). */
export function Drawer({ open, onClose, labelledBy, dismissible = true, children }: OverlayProps) {
  const ref = useOverlayBehaviour(open, dismissible, onClose);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div
        className="animate-fade-in absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="animate-slide-in-right relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl outline-none"
      >
        {children}
      </div>
    </div>
  );
}

export function CloseButton({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:outline-none"
    >
      <X className="size-5" />
    </button>
  );
}

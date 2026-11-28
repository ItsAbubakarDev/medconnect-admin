"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { messageOf } from "@/lib/api";
import { useFocusTrap } from "@/lib/use-focus-trap";

import { Alert, Button } from "./ui";

// Clicks this soon after the dialog opens are ignored: a double-click on the button that
// opened it must neither confirm (if it lands on the confirm button) nor dismiss the question
// before it's read (if it lands on the backdrop).
export const ARM_DELAY_MS = 400;

export const REASON_MIN = 3;
export const REASON_MAX = 500;

export interface ReasonField {
  /** Required reasons must be 3–500 characters; optional ones empty or 3–500. */
  required: boolean;
  label: string;
  hint?: ReactNode;
}

/** Why a reason can't be sent yet, or null when it's fine. */
export function reasonProblem(text: string, required: boolean): string | null {
  const length = text.trim().length;
  if (length === 0) return required ? "A reason is required." : null;
  if (length < REASON_MIN) return `At least ${REASON_MIN} characters.`;
  if (length > REASON_MAX) return `At most ${REASON_MAX} characters.`;
  return null;
}

/**
 * "Are you sure?" for every admin action. It says what will happen; with `reason`, it asks for
 * one and the confirm button stays disabled until it's valid. The safe choice (or the reason box)
 * has the focus; Escape or a click outside closes it (not while a typed reason would be lost).
 * `onConfirm` runs the action with the trimmed reason (null when none); if it throws, the
 * server's message is shown here and the dialog stays open.
 */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  busyLabel,
  cancelLabel = "Cancel",
  tone = "primary",
  reason,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busyLabel: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  reason?: ReasonField;
  onConfirm: (reason: string | null) => Promise<void>;
  onClose: () => void;
}) {
  const ids = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [touched, setTouched] = useState(false);
  const safeButton = useRef<HTMLButtonElement>(null);
  const reasonBox = useRef<HTMLTextAreaElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel);
  const openedAt = useRef(0);
  // Kept in refs so the focus/Escape setup runs once even if the parent re-renders.
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  });

  useEffect(() => {
    openedAt.current = Date.now();
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (reasonBox.current ?? safeButton.current)?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busyRef.current && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (opener?.isConnected) opener.focus(); // back to where the admin was
    };
  }, []);

  const justOpened = () => Date.now() - openedAt.current < ARM_DELAY_MS;
  const problem = reason ? reasonProblem(text, reason.required) : null;
  const length = text.trim().length;

  async function confirm() {
    if (busy || problem || justOpened()) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm(reason && length > 0 ? text.trim() : null);
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onMouseDown={(e) => {
        e.preventDefault(); // a press here (e.g. a double-click's second click) mustn't pull focus off the dialog
        if (!busy && !justOpened() && text.trim() === "") onClose();
      }}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${ids}-title`}
        aria-describedby={`${ids}-body`}
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 sm:p-6"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id={`${ids}-title`} className="text-lg font-bold text-ink">
          {title}
        </h2>
        <div id={`${ids}-body`} className="mt-2 space-y-2 text-sm text-slate-700">
          {children}
        </div>
        {reason && (
          <div className="mt-4 space-y-1">
            <label htmlFor={`${ids}-reason`} className="block text-sm font-medium text-ink">
              {reason.label}
              {reason.required ? <span className="text-red-600"> *</span> : <span className="font-normal text-slate-500"> (optional)</span>}
            </label>
            <textarea
              ref={reasonBox}
              id={`${ids}-reason`}
              rows={4}
              value={text}
              disabled={busy}
              aria-invalid={touched && problem ? true : undefined}
              aria-describedby={`${ids}-reason-help`}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => setTouched(true)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:bg-slate-50 aria-[invalid=true]:border-red-400"
            />
            <div id={`${ids}-reason-help`} className="flex justify-between gap-3 text-xs">
              <span className={touched && problem ? "text-red-700" : "text-slate-500"}>
                {(touched || length > 0) && problem ? problem : (reason.hint ?? `${REASON_MIN}–${REASON_MAX} characters.`)}
              </span>
              <span className={`shrink-0 tabular-nums ${length > REASON_MAX ? "font-semibold text-red-700" : "text-slate-500"}`}>
                {length}/{REASON_MAX}
              </span>
            </div>
          </div>
        )}
        {error && (
          <div className="mt-4">
            <Alert tone="error">{error}</Alert>
          </div>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button ref={safeButton} variant="secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={tone} onClick={confirm} disabled={busy || problem !== null}>
            {busy ? busyLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

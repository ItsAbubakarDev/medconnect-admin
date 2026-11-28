"use client";

import { useState } from "react";

import { actionLabel, formatDateTime } from "@/lib/format";
import type { AuditEntry } from "@/lib/types";

import { Muted, focusRing } from "./ui";

/** The details JSON of an audit row (before/after values), readable and wrapped. */
export function DetailsJson({ details }: { details: unknown }) {
  if (details === null || details === undefined) return <Muted>No details recorded.</Muted>;
  return (
    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800">
      {JSON.stringify(details, null, 2)}
    </pre>
  );
}

/** What admins did to this doctor/patient, newest first (admin_actions rows). */
export function HistoryList({ entries }: { entries: AuditEntry[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (entries.length === 0) return <p className="text-sm text-slate-500">No admin actions yet.</p>;
  return (
    <ol className="divide-y divide-slate-100 text-sm">
      {entries.map((e) => (
        <li key={e.id} className="py-2.5 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="font-semibold text-ink">{actionLabel(e.action)}</span>
            <span className="text-xs text-slate-500">{formatDateTime(e.created_at)}</span>
          </div>
          <p className="text-xs text-slate-500">by {e.admin_email ?? "a removed admin"}</p>
          {e.reason && <p className="mt-1 whitespace-pre-wrap break-words text-slate-700">“{e.reason}”</p>}
          {e.details !== null && e.details !== undefined && (
            <>
              <button
                type="button"
                className={`mt-1 rounded text-xs font-medium text-brand-700 hover:underline ${focusRing}`}
                aria-expanded={open === e.id}
                onClick={() => setOpen(open === e.id ? null : e.id)}
              >
                {open === e.id ? "Hide details" : "Show details"}
              </button>
              {open === e.id && (
                <div className="mt-2">
                  <DetailsJson details={e.details} />
                </div>
              )}
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

"use client";

import { useState } from "react";

import { Alert, Button, ErrorState, Muted } from "@/components/ui";
import { api, messageOf } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { DoctorDocument } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const KINDS: Record<DoctorDocument["kind"], string> = {
  degree: "Degree",
  pmdc_certificate: "PMDC certificate",
  other: "Other document",
};

function size(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * The degree and PMDC certificate the doctor uploaded as proof: what the reviewer compares with
 * the profile and the PMDC register. Files need the admin's session, so they're fetched and
 * then shown in a new tab. `version` changes when the doctor sends the profile again.
 */
export function DoctorDocuments({ doctorId, version }: { doctorId: number; version: string | null }) {
  const documents = useApi<DoctorDocument[]>(`/admin/doctors/${doctorId}/documents${version ? `?v=${encodeURIComponent(version)}` : ""}`);
  const [opening, setOpening] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function open(d: DoctorDocument) {
    setOpening(d.id);
    setError(null);
    // Opened in the click itself: after the download, browsers would block it as a pop-up.
    const tab = window.open("", "_blank");
    try {
      const file = await api<Blob>(`/admin/doctors/${doctorId}/documents/${d.id}/file`, { responseType: "blob" });
      const url = URL.createObjectURL(file);
      if (tab) tab.location.href = url;
      else setError("Your browser blocked the new tab. Allow pop-ups for this site, then try again.");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      tab?.close();
      setError(`Couldn't open ${d.original_filename}: ${messageOf(e)}`);
    } finally {
      setOpening(null);
    }
  }

  return (
    <div className="rounded-xl border-2 border-brand-200 bg-brand-50 p-4" data-testid="doctor-documents">
      <h3 className="font-semibold text-brand-900">Documents from the doctor</h3>
      {documents.error && <ErrorState message={`Couldn't load the documents: ${documents.error.message}`} onRetry={documents.reload} />}
      {!documents.data ? (
        !documents.error && <p className="mt-2 text-sm text-slate-700">Loading…</p>
      ) : documents.data.length === 0 ? (
        <p className="mt-2 text-sm text-slate-700">Nothing uploaded yet. A profile can&apos;t be approved without a degree or PMDC certificate.</p>
      ) : (
        <ul className="mt-2 divide-y divide-brand-200">
          {documents.data.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-semibold text-ink">{KINDS[d.kind] ?? d.kind}</span>
                <span className="block break-all text-slate-700">{d.title ?? d.original_filename}</span>
                <Muted>
                  {size(d.size_bytes)} · uploaded {formatDateTime(d.uploaded_at)}
                </Muted>
              </span>
              <Button size="sm" variant="secondary" onClick={() => open(d)} disabled={opening !== null} aria-label={`Open ${d.original_filename}`}>
                {opening === d.id ? "Opening…" : "Open"}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <div className="mt-2">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
    </div>
  );
}

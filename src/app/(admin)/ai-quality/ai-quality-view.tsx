"use client";

import type { ReactNode } from "react";

import { DataTable, EmptyState, ErrorState, FilterTabs, Loading, Muted, PageHeader, Stat } from "@/components/ui";
import type { Column } from "@/components/ui";
import { fieldLabel, formatDay } from "@/lib/format";
import type { AiFieldQuality, AiFlagCounts, AiLineCounts, AiModelQuality, AiQuality } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useQueryParams } from "@/lib/use-query-params";

type Period = "7" | "30" | "90" | "all";
const PERIODS: { value: Period; label: string }[] = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

const FIELD_NAMES: Record<string, string> = {
  hpi: "History of the complaint",
  chief_complaint: "Main complaint",
  relevant_history: "Relevant history",
  follow_up: "Follow-up",
};

const ORIGINS: Record<string, string> = {
  rules: "Word rules",
  ai: "AI model (only what the rules missed)",
};

/** Lines the doctor decided on: the base for the percentages (pending lines aren't judged yet). */
function decided(c: AiLineCounts): number {
  return c.accepted + c.edited + c.rejected;
}

function pct(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((100 * part) / whole)}%` : "—";
}

function CountPct({ n, of }: { n: number; of: number }) {
  if (of === 0) return <Muted>—</Muted>;
  return (
    <span>
      {n} <span className="text-slate-500">({pct(n, of)})</span>
    </span>
  );
}

function lineColumns<T extends AiLineCounts>(): Column<T>[] {
  return [
    { header: "Lines", cell: (r) => (r.lines === 0 ? <Muted>0</Muted> : r.lines), className: "md:text-right md:w-20" },
    { header: "Accepted as written", cell: (r) => <CountPct n={r.accepted} of={decided(r)} /> },
    {
      header: "Edited",
      cell: (r) => (
        <span>
          <CountPct n={r.edited} of={decided(r)} />
          {r.edit_change_pct !== null && <span className="block text-xs text-slate-500">about {Math.round(r.edit_change_pct)}% of the line changed</span>}
        </span>
      ),
    },
    { header: "Rejected", cell: (r) => <CountPct n={r.rejected} of={decided(r)} /> },
    { header: "Not decided yet", cell: (r) => (r.pending === 0 ? <Muted>0</Muted> : r.pending) },
    {
      header: "Unsupported",
      cell: (r) =>
        r.unsupported === 0 ? (
          <Muted>0</Muted>
        ) : (
          <span>
            {r.unsupported}
            <span className="block text-xs text-slate-500">{r.unsupported_rejected} rejected</span>
          </span>
        ),
    },
    {
      header: "Medicine / number warnings",
      cell: (r) =>
        r.unverified === 0 ? (
          <Muted>0</Muted>
        ) : (
          <span>
            {r.unverified}
            <span className="block text-xs text-slate-500">{r.unverified_rejected} rejected</span>
          </span>
        ),
    },
  ];
}

const FIELD_COLUMNS: Column<AiFieldQuality>[] = [
  { header: "Note field", cell: (r) => <span className="font-medium text-ink">{FIELD_NAMES[r.field] ?? fieldLabel(r.field)}</span> },
  ...lineColumns<AiFieldQuality>(),
];

const MODEL_COLUMNS: Column<AiModelQuality>[] = [
  {
    header: "Note model",
    cell: (r) => <span className="font-mono text-xs text-ink">{r.note_model ?? <Muted>not recorded</Muted>}</span>,
  },
  { header: "Recordings", cell: (r) => r.sessions, className: "md:text-right md:w-24" },
  ...lineColumns<AiModelQuality>(),
];

const FLAG_COLUMNS: Column<AiFlagCounts>[] = [
  { header: "Found by", cell: (r) => <span className="font-medium text-ink">{ORIGINS[r.origin] ?? r.origin}</span> },
  { header: "Red flags", cell: (r) => r.total, className: "md:text-right md:w-24" },
  { header: "Still open", cell: (r) => <CountPct n={r.open} of={r.total} /> },
  { header: "Acknowledged", cell: (r) => <CountPct n={r.acknowledged} of={r.total} /> },
  { header: "Resolved", cell: (r) => <CountPct n={r.resolved} of={r.total} /> },
  { header: "Dismissed as not applying", cell: (r) => <CountPct n={r.dismissed} of={r.total} /> },
];

function totals(rows: AiLineCounts[]): AiLineCounts {
  const sum = (key: keyof AiLineCounts) => rows.reduce((n, r) => n + ((r[key] as number | null) ?? 0), 0);
  return {
    lines: sum("lines"),
    accepted: sum("accepted"),
    edited: sum("edited"),
    rejected: sum("rejected"),
    pending: sum("pending"),
    unsupported: sum("unsupported"),
    unsupported_rejected: sum("unsupported_rejected"),
    unverified: sum("unverified"),
    unverified_rejected: sum("unverified_rejected"),
    edit_change_pct: null,
  };
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      {note && <p className="mb-2 text-sm text-slate-600">{note}</p>}
      {children}
    </section>
  );
}

function Figures({ q }: { q: AiQuality }) {
  const all = totals(q.by_field);
  const judged = decided(all);
  const failed = q.sessions.by_status.failed ?? 0;
  const fields = q.by_field.filter((f) => f.lines > 0);
  return (
    <div className="space-y-6">
      <Section title="Recordings">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Recordings" value={q.sessions.total} hint="the patient agreed to recording" />
          <Stat label="Notes ready" value={q.sessions.by_status.ready ?? 0} />
          <Stat label="Notes reviewed" value={q.sessions.reviewed} hint="the doctor finished the review" />
          <Stat label="Failed" value={failed} tone={failed > 0 ? "highlight" : "plain"} hint="couldn't be processed" />
        </div>
      </Section>

      <Section title="Draft-note lines" note="Percentages are of the lines a doctor decided on.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="Accepted as written" value={pct(all.accepted, judged)} hint={`${all.accepted} of ${judged} lines`} />
          <Stat label="Edited" value={pct(all.edited, judged)} hint={`${all.edited} of ${judged} lines`} />
          <Stat label="Rejected" value={pct(all.rejected, judged)} hint={`${all.rejected} of ${judged} lines`} />
          <Stat
            label="Unsupported lines rejected"
            value={pct(all.unsupported_rejected, all.unsupported)}
            hint={`${all.unsupported_rejected} of ${all.unsupported} lines marked unsupported`}
          />
          <Stat
            label="Warned lines rejected"
            value={pct(all.unverified_rejected, all.unverified)}
            hint={`${all.unverified_rejected} of ${all.unverified} lines with a medicine or number not in the cited lines`}
          />
        </div>
      </Section>

      <Section
        title="By note field"
        note="A field with many edits or rejections is where the AI needs improving first."
      >
        {fields.length === 0 ? (
          <EmptyState title="No draft-note lines in this period" />
        ) : (
          <DataTable caption="Doctors' decisions on the AI's note lines, by field" columns={FIELD_COLUMNS} rows={fields} rowKey={(r) => r.field} />
        )}
      </Section>

      <Section title="By note model" note="Compare a new model or prompt with the previous one.">
        {q.by_model.length === 0 ? (
          <EmptyState title="No notes written in this period" />
        ) : (
          <DataTable
            caption="Doctors' decisions on the AI's note lines, by note model"
            columns={MODEL_COLUMNS}
            rows={q.by_model}
            rowKey={(r) => r.note_model ?? "none"}
          />
        )}
      </Section>

      <Section
        title="Red flags from consultations"
        note="Warnings raised from what was said during recorded consultations. Many dismissals mean false alarms."
      >
        {q.red_flags.length === 0 ? (
          <EmptyState title="No red flags in this period" />
        ) : (
          <DataTable caption="Red flags from consultations, by where they came from" columns={FLAG_COLUMNS} rows={q.red_flags} rowKey={(r) => r.origin} />
        )}
      </Section>
    </div>
  );
}

export function AiQualityView() {
  const { get, set } = useQueryParams();
  const period: Period = (PERIODS.find((p) => p.value === get("days"))?.value ?? "30") as Period;
  const { data, previous, loading, error, reload } = useApi<AiQuality>(
    period === "all" ? "/admin/ai-quality" : `/admin/ai-quality?days=${period}`,
  );
  const shown = data ?? previous;

  return (
    <>
      <PageHeader
        title="AI quality"
        subtitle="How doctors judged the AI scribe's draft notes and red flags. Counts only: no text, no patients."
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <FilterTabs label="Period" options={PERIODS} value={period} onChange={(v) => set({ days: v === "30" ? null : v })} />
        {shown?.since && <p className="text-sm text-slate-500">Since {formatDay(shown.since)}</p>}
      </div>
      {error ? (
        <ErrorState message={`Couldn't load the figures: ${error.message}`} onRetry={reload} />
      ) : !shown ? (
        <Loading />
      ) : shown.sessions.total === 0 && shown.red_flags.length === 0 ? (
        <EmptyState title="No recorded consultations in this period">
          Figures appear once doctors record consultations with the AI scribe and review its notes.
        </EmptyState>
      ) : (
        <div className={loading ? "opacity-60" : ""} aria-busy={loading || undefined}>
          <Figures q={shown} />
        </div>
      )}
    </>
  );
}

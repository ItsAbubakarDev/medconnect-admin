"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

import { APPOINTMENT, AppointmentBadge } from "@/components/status-badges";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Loading,
  Muted,
  PageHeader,
  Pagination,
  Select,
  linkClass,
} from "@/components/ui";
import type { Column } from "@/components/ui";
import { queryString } from "@/lib/api";
import { formatDate, formatDay, formatTime } from "@/lib/format";
import type { AppointmentItem, AppointmentStatus, Paged } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useQueryParams } from "@/lib/use-query-params";

const PAGE_SIZE = 25;
const FILTERS = ["status", "date_from", "date_to", "doctor_id", "patient_id"] as const;
type Filters = Record<(typeof FILTERS)[number], string>;

const CANCELLED_BY: Record<string, string> = { patient: "Patient", doctor: "Doctor", admin: "hamaradoctor" };

const columns: Column<AppointmentItem>[] = [
  { header: "ID", cell: (a) => <span className="font-mono text-xs">{a.id}</span> },
  {
    header: "When",
    cell: (a) => (
      <span className="whitespace-nowrap">
        {formatDate(a.date)}
        <span className="block text-xs text-slate-500">
          {formatTime(a.start_time)}–{formatTime(a.end_time)}
        </span>
      </span>
    ),
  },
  {
    header: "Doctor",
    cell: (a) => (
      <Link href={`/doctors/${a.doctor.id}`} className={linkClass}>
        {a.doctor.full_name ?? `Doctor #${a.doctor.id}`}
      </Link>
    ),
  },
  {
    header: "Patient",
    cell: (a) => (
      <Link href={`/patients/${a.patient.id}`} className={linkClass}>
        {a.patient.full_name ?? `Patient #${a.patient.id}`}
      </Link>
    ),
  },
  { header: "Status", cell: (a) => <AppointmentBadge status={a.status} /> },
  { header: "Cancelled by", cell: (a) => (a.cancelled_by ? (CANCELLED_BY[a.cancelled_by] ?? a.cancelled_by) : <Muted>—</Muted>) },
  { header: "Booked", cell: (a) => <span className="whitespace-nowrap">{formatDay(a.created_at)}</span> },
];

function FilterForm({ applied, onApply }: { applied: Filters; onApply: (filters: Filters) => void }) {
  const [draft, setDraft] = useState<Filters>(applied);
  const update = (key: keyof Filters) => (e: { target: { value: string } }) => setDraft((f) => ({ ...f, [key]: e.target.value }));
  const badRange = draft.date_from && draft.date_to && draft.date_from > draft.date_to;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!badRange) onApply(draft);
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-6">
      <Field label="Status" htmlFor="appt-status">
        <Select id="appt-status" value={draft.status} onChange={update("status")}>
          <option value="">Any status</option>
          {(Object.keys(APPOINTMENT) as AppointmentStatus[]).map((s) => (
            <option key={s} value={s}>
              {APPOINTMENT[s].label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="From" htmlFor="appt-from">
        <Input id="appt-from" type="date" value={draft.date_from} onChange={update("date_from")} />
      </Field>
      <Field label="To" htmlFor="appt-to">
        <Input id="appt-to" type="date" value={draft.date_to} onChange={update("date_to")} aria-invalid={badRange ? true : undefined} />
      </Field>
      <Field label="Doctor ID" htmlFor="appt-doctor">
        <Input id="appt-doctor" type="number" inputMode="numeric" min={1} value={draft.doctor_id} onChange={update("doctor_id")} />
      </Field>
      <Field label="Patient ID" htmlFor="appt-patient">
        <Input id="appt-patient" type="number" inputMode="numeric" min={1} value={draft.patient_id} onChange={update("patient_id")} />
      </Field>
      <div className="flex items-end">
        <Button type="submit" variant="secondary" className="w-full" disabled={Boolean(badRange)}>
          Apply filters
        </Button>
      </div>
      {badRange && <p className="text-sm text-red-700 sm:col-span-2 lg:col-span-6">&ldquo;From&rdquo; must be on or before &ldquo;To&rdquo;.</p>}
    </form>
  );
}

export function AppointmentsView() {
  const query = useQueryParams();
  const applied = Object.fromEntries(FILTERS.map((key) => [key, query.get(key)])) as Filters;
  const list = useApi<Paged<AppointmentItem>>(`/admin/appointments${queryString({ ...applied, page: query.page, page_size: PAGE_SIZE })}`);
  const shown = list.data ?? list.previous;
  const filtered = FILTERS.some((key) => applied[key]);

  return (
    <>
      <PageHeader title="Appointments" subtitle="Read-only. Reasons for visit and notes are never shown here." />
      <div className="mb-4 space-y-2">
        <FilterForm key={FILTERS.map((k) => applied[k]).join("|")} applied={applied} onApply={(f) => query.set(f)} />
        {filtered && (
          <Button variant="ghost" size="sm" onClick={() => query.set(Object.fromEntries(FILTERS.map((k) => [k, null])))}>
            Clear filters
          </Button>
        )}
      </div>
      {list.error && <ErrorState message={`Couldn't load appointments: ${list.error.message}`} onRetry={list.reload} />}
      {!shown ? (
        !list.error && <Loading />
      ) : shown.items.length === 0 ? (
        <EmptyState title="No appointments found">{filtered ? "Nothing matches these filters." : "No appointments yet."}</EmptyState>
      ) : (
        <>
          <DataTable caption="Appointments" columns={columns} rows={shown.items} rowKey={(a) => a.id} busy={list.loading} />
          <Pagination page={shown.page} pageSize={shown.page_size} total={shown.total} noun="appointments" onPage={(page) => query.set({ page })} />
        </>
      )}
    </>
  );
}

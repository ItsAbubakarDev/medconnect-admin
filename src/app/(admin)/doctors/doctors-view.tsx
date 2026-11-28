"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

import { useShell } from "@/components/admin-shell";
import { AccountBadge, VERIFICATION, VerificationBadge } from "@/components/status-badges";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  FilterTabs,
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
import { CITIES } from "@/lib/cities";
import { formatDay } from "@/lib/format";
import type { DoctorListItem, Paged, VerificationStatus } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useQueryParams } from "@/lib/use-query-params";

const PAGE_SIZE = 25;
const STATUSES: VerificationStatus[] = ["pending", "verified", "rejected", "suspended", "draft"];

const columns: Column<DoctorListItem>[] = [
  {
    header: "Doctor",
    cell: (d) => (
      <Link href={`/doctors/${d.id}`} className={linkClass}>
        {d.full_name ?? "Unnamed doctor"}
      </Link>
    ),
  },
  { header: "Email", cell: (d) => <span className="break-words">{d.email}</span> },
  { header: "Specialty", cell: (d) => d.specialty ?? <Muted>—</Muted> },
  { header: "City", cell: (d) => d.city ?? <Muted>—</Muted> },
  { header: "PMDC number", cell: (d) => (d.pmdc_number ? <span className="font-mono">{d.pmdc_number}</span> : <Muted>—</Muted>) },
  { header: "Status", cell: (d) => <VerificationBadge status={d.verification_status} /> },
  { header: "Account", cell: (d) => <AccountBadge active={d.is_active} /> },
  { header: "Joined", cell: (d) => <span className="whitespace-nowrap">{formatDay(d.created_at)}</span> },
];

/** The search/specialty boxes: typed freely, applied on Enter or "Search". */
function SearchForm({ q, specialty, onApply }: { q: string; specialty: string; onApply: (q: string, specialty: string) => void }) {
  const [draftQ, setDraftQ] = useState(q);
  const [draftSpecialty, setDraftSpecialty] = useState(specialty);

  function submit(e: FormEvent) {
    e.preventDefault();
    onApply(draftQ.trim(), draftSpecialty.trim());
  }

  return (
    <form onSubmit={submit} role="search" className="contents">
      <Field label="Search" htmlFor="doctor-q" className="sm:col-span-2">
        <Input
          id="doctor-q"
          type="search"
          placeholder="Name, email or PMDC number"
          value={draftQ}
          onChange={(e) => setDraftQ(e.target.value)}
        />
      </Field>
      <Field label="Specialty" htmlFor="doctor-specialty">
        <Input
          id="doctor-specialty"
          type="search"
          placeholder="e.g. Cardiology"
          value={draftSpecialty}
          onChange={(e) => setDraftSpecialty(e.target.value)}
        />
      </Field>
      <div className="flex items-end">
        <Button type="submit" variant="secondary" className="w-full">
          Search
        </Button>
      </div>
    </form>
  );
}

export function DoctorsView() {
  const query = useQueryParams();
  const { stats } = useShell();
  const status = query.get("status");
  const q = query.get("q");
  const specialty = query.get("specialty");
  const city = query.get("city");

  const list = useApi<Paged<DoctorListItem>>(
    `/admin/doctors${queryString({ status, q, specialty, city, page: query.page, page_size: PAGE_SIZE })}`,
  );
  const shown = list.data ?? list.previous;
  const counts = stats.data?.doctors;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : null;
  const filtered = Boolean(q || specialty || city);

  return (
    <>
      <PageHeader title="Doctors" subtitle="Every doctor account, whatever its verification status." />
      <div className="mb-4 space-y-3">
        <FilterTabs
          label="Verification status"
          value={status}
          onChange={(value) => query.set({ status: value })}
          options={[
            { value: "", label: "All", count: total },
            ...STATUSES.map((s) => ({ value: s, label: VERIFICATION[s].label, count: counts?.[s] ?? null })),
          ]}
        />
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Re-created when the URL changes (e.g. "Clear filters"), so the boxes show what's applied. */}
          <SearchForm key={`${q}|${specialty}`} q={q} specialty={specialty} onApply={(nq, ns) => query.set({ q: nq, specialty: ns })} />
          <Field label="City" htmlFor="doctor-city">
            <Select id="doctor-city" value={city} onChange={(e) => query.set({ city: e.target.value })}>
              <option value="">Any city</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {filtered && (
          <Button variant="ghost" size="sm" onClick={() => query.set({ q: null, specialty: null, city: null })}>
            Clear search and filters
          </Button>
        )}
      </div>

      {list.error && <ErrorState message={`Couldn't load doctors: ${list.error.message}`} onRetry={list.reload} />}
      {!shown ? (
        !list.error && <Loading />
      ) : shown.items.length === 0 ? (
        <EmptyState title="No doctors found">
          {filtered || status ? "Nothing matches these filters." : "No doctor has signed up yet."}
        </EmptyState>
      ) : (
        <>
          <DataTable caption="Doctors" columns={columns} rows={shown.items} rowKey={(d) => d.id} busy={list.loading} />
          <Pagination page={shown.page} pageSize={shown.page_size} total={shown.total} noun="doctors" onPage={(page) => query.set({ page })} />
        </>
      )}
    </>
  );
}

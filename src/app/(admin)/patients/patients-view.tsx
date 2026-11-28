"use client";

import Link from "next/link";
import { useState } from "react";

import { AccountBadge } from "@/components/status-badges";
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
  linkClass,
} from "@/components/ui";
import type { Column } from "@/components/ui";
import { queryString } from "@/lib/api";
import { formatDay } from "@/lib/format";
import type { Paged, PatientListItem } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useQueryParams } from "@/lib/use-query-params";

const PAGE_SIZE = 25;

const columns: Column<PatientListItem>[] = [
  {
    header: "Patient",
    cell: (p) => (
      <Link href={`/patients/${p.id}`} className={linkClass}>
        {p.full_name ?? "No name given"}
      </Link>
    ),
  },
  { header: "Email", cell: (p) => <span className="break-words">{p.email}</span> },
  { header: "Account", cell: (p) => <AccountBadge active={p.is_active} /> },
  { header: "Family", cell: (p) => (p.family_count ? `+${p.family_count}` : <Muted>—</Muted>), className: "md:text-right" },
  { header: "Appointments", cell: (p) => p.appointments_total, className: "md:text-right" },
  { header: "Joined", cell: (p) => <span className="whitespace-nowrap">{formatDay(p.created_at)}</span> },
];

function SearchForm({ q, onApply }: { q: string; onApply: (q: string) => void }) {
  const [draft, setDraft] = useState(q);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onApply(draft.trim());
      }}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-end"
    >
      <Field label="Search" htmlFor="patient-q" className="flex-1">
        <Input
          id="patient-q"
          type="search"
          placeholder="Name, email or a family member's name"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </Field>
      <Button type="submit" variant="secondary">
        Search
      </Button>
    </form>
  );
}

export function PatientsView() {
  const query = useQueryParams();
  const q = query.get("q");
  const list = useApi<Paged<PatientListItem>>(`/admin/patients${queryString({ q, page: query.page, page_size: PAGE_SIZE })}`);
  const shown = list.data ?? list.previous;

  return (
    <>
      <PageHeader
        title="Patients"
        subtitle="Patient accounts (with the family members each one manages). Admins see account details and counts only, never health data."
      />
      <div className="mb-4 space-y-2">
        <SearchForm key={q} q={q} onApply={(value) => query.set({ q: value })} />
        {q && (
          <Button variant="ghost" size="sm" onClick={() => query.set({ q: null })}>
            Clear search
          </Button>
        )}
      </div>
      {list.error && <ErrorState message={`Couldn't load patients: ${list.error.message}`} onRetry={list.reload} />}
      {!shown ? (
        !list.error && <Loading />
      ) : shown.items.length === 0 ? (
        <EmptyState title="No patients found">{q ? <>Nobody matches &ldquo;{q}&rdquo;.</> : <Muted>No patient has signed up yet.</Muted>}</EmptyState>
      ) : (
        <>
          <DataTable caption="Patients" columns={columns} rows={shown.items} rowKey={(p) => p.id} busy={list.loading} />
          <Pagination page={shown.page} pageSize={shown.page_size} total={shown.total} noun="patients" onPage={(page) => query.set({ page })} />
        </>
      )}
    </>
  );
}

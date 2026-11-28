"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";

import { DetailsJson } from "@/components/history-list";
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
  focusRing,
  linkClass,
} from "@/components/ui";
import type { Column } from "@/components/ui";
import { queryString } from "@/lib/api";
import { ACTION_LABELS, actionLabel, formatDateTime } from "@/lib/format";
import type { AuditEntry, Paged } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useQueryParams } from "@/lib/use-query-params";

const PAGE_SIZE = 50;
const FILTERS = ["action", "target_type", "target_id"] as const;
type Filters = Record<(typeof FILTERS)[number], string>;

function Target({ entry }: { entry: AuditEntry }) {
  const label = entry.target_label ?? `${entry.target_type} #${entry.target_id}`;
  return (
    <span>
      {entry.target_type === "doctor" ? (
        <Link href={`/doctors/${entry.target_id}`} className={linkClass}>
          {label}
        </Link>
      ) : (
        <span className="text-ink">{label}</span>
      )}
      <span className="block text-xs text-slate-500">
        {entry.target_type} #{entry.target_id}
      </span>
    </span>
  );
}

function FilterForm({ applied, onApply }: { applied: Filters; onApply: (filters: Filters) => void }) {
  const [draft, setDraft] = useState<Filters>(applied);
  const update = (key: keyof Filters) => (e: { target: { value: string } }) => setDraft((f) => ({ ...f, [key]: e.target.value }));
  function submit(e: FormEvent) {
    e.preventDefault();
    onApply(draft);
  }
  const knownAction = !draft.action || draft.action in ACTION_LABELS;
  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-4">
      <Field label="Action" htmlFor="audit-action">
        <Select id="audit-action" value={draft.action} onChange={update("action")}>
          <option value="">Any action</option>
          {Object.entries(ACTION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label} ({value})
            </option>
          ))}
          {!knownAction && <option value={draft.action}>{draft.action}</option>}
        </Select>
      </Field>
      <Field label="Target type" htmlFor="audit-target-type">
        <Select id="audit-target-type" value={draft.target_type} onChange={update("target_type")}>
          <option value="">Any target</option>
          <option value="doctor">Doctor</option>
          <option value="user">User account</option>
          <option value="review">Review</option>
        </Select>
      </Field>
      <Field label="Target ID" htmlFor="audit-target-id">
        <Input id="audit-target-id" type="number" inputMode="numeric" min={1} value={draft.target_id} onChange={update("target_id")} />
      </Field>
      <div className="flex items-end">
        <Button type="submit" variant="secondary" className="w-full">
          Apply filters
        </Button>
      </div>
    </form>
  );
}

export function AuditView() {
  const query = useQueryParams();
  const applied = Object.fromEntries(FILTERS.map((key) => [key, query.get(key)])) as Filters;
  const adminUserId = query.get("admin_user_id");
  const list = useApi<Paged<AuditEntry>>(
    `/admin/audit${queryString({ ...applied, admin_user_id: adminUserId, page: query.page, page_size: PAGE_SIZE })}`,
  );
  const shown = list.data ?? list.previous;
  const filtered = FILTERS.some((key) => applied[key]) || Boolean(adminUserId);
  const [open, setOpen] = useState<Set<number>>(new Set());

  const toggle = (id: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const columns: Column<AuditEntry>[] = [
    { header: "When", cell: (e) => <span className="whitespace-nowrap">{formatDateTime(e.created_at)}</span> },
    { header: "Admin", cell: (e) => (e.admin_email ? <span className="break-words">{e.admin_email}</span> : <Muted>removed admin</Muted>) },
    {
      header: "Action",
      cell: (e) => (
        <span>
          <span className="font-medium text-ink">{actionLabel(e.action)}</span>
          <span className="block font-mono text-xs text-slate-500">{e.action}</span>
        </span>
      ),
    },
    { header: "Target", cell: (e) => <Target entry={e} /> },
    { header: "Reason", cell: (e) => (e.reason ? <span className="whitespace-pre-wrap">{e.reason}</span> : <Muted>—</Muted>) },
    { header: "IP", cell: (e) => (e.ip ? <span className="font-mono text-xs">{e.ip}</span> : <Muted>—</Muted>) },
    {
      header: "",
      mobileLabel: false,
      className: "md:text-right",
      cell: (e) => (
        <button
          type="button"
          aria-expanded={open.has(e.id)}
          onClick={() => toggle(e.id)}
          className={`whitespace-nowrap rounded text-sm font-medium text-brand-700 hover:underline ${focusRing}`}
        >
          {open.has(e.id) ? "Hide details" : "Details"}
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Audit log" subtitle="Every change made on the admin site, newest first." />
      <div className="mb-4 space-y-2">
        <FilterForm key={FILTERS.map((k) => applied[k]).join("|")} applied={applied} onApply={(f) => query.set(f)} />
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => query.set({ ...Object.fromEntries(FILTERS.map((k) => [k, null])), admin_user_id: null })}
          >
            Clear filters
          </Button>
        )}
      </div>
      {list.error && <ErrorState message={`Couldn't load the audit log: ${list.error.message}`} onRetry={list.reload} />}
      {!shown ? (
        !list.error && <Loading />
      ) : shown.items.length === 0 ? (
        <EmptyState title="No entries found">{filtered ? "Nothing matches these filters." : "No admin actions yet."}</EmptyState>
      ) : (
        <>
          <DataTable
            caption="Audit log"
            columns={columns}
            rows={shown.items}
            rowKey={(e) => e.id}
            busy={list.loading}
            expanded={(e) =>
              open.has(e.id) ? (
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Details</p>
                  <DetailsJson details={e.details} />
                </div>
              ) : null
            }
          />
          <Pagination page={shown.page} pageSize={shown.page_size} total={shown.total} noun="entries" onPage={(page) => query.set({ page })} />
        </>
      )}
    </>
  );
}

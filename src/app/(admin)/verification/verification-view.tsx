"use client";

import Link from "next/link";

import { ButtonLink, DataTable, EmptyState, ErrorState, Loading, Muted, PageHeader, Pagination, linkClass } from "@/components/ui";
import type { Column } from "@/components/ui";
import { queryString } from "@/lib/api";
import { formatDateTime, waitedFor } from "@/lib/format";
import type { DoctorListItem, Paged } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useNow } from "@/lib/use-now";
import { useQueryParams } from "@/lib/use-query-params";

const PAGE_SIZE = 25;

export function VerificationView() {
  const query = useQueryParams();
  const now = useNow();
  const list = useApi<Paged<DoctorListItem>>(
    `/admin/doctors${queryString({ status: "pending", page: query.page, page_size: PAGE_SIZE })}`,
  );
  const shown = list.data ?? list.previous;

  const columns: Column<DoctorListItem>[] = [
    {
      header: "Doctor",
      cell: (d) => (
        <Link href={`/doctors/${d.id}`} className={linkClass}>
          {d.full_name ?? "Unnamed doctor"}
        </Link>
      ),
    },
    { header: "PMDC number", cell: (d) => (d.pmdc_number ? <span className="font-mono">{d.pmdc_number}</span> : <Muted>—</Muted>) },
    { header: "Specialty", cell: (d) => d.specialty ?? <Muted>—</Muted> },
    { header: "City", cell: (d) => d.city ?? <Muted>—</Muted> },
    {
      header: "Waiting",
      cell: (d) =>
        d.verification_submitted_at ? (
          <span title={`Submitted ${formatDateTime(d.verification_submitted_at)}`}>
            <span className="font-semibold text-ink">{waitedFor(d.verification_submitted_at, now) ?? "…"}</span>
            <span className="block text-xs text-slate-500">since {formatDateTime(d.verification_submitted_at)}</span>
          </span>
        ) : (
          <Muted>—</Muted>
        ),
    },
    { header: "Email", cell: (d) => <span className="break-words">{d.email}</span> },
    {
      header: "",
      mobileLabel: false,
      className: "md:text-right",
      cell: (d) => (
        <ButtonLink href={`/doctors/${d.id}`} size="sm" aria-label={`Review ${d.full_name ?? "doctor"}`}>
          Review
        </ButtonLink>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Verification queue"
        subtitle="Doctors who submitted their profile, oldest first. Check each PMDC number on the PMDC register, then approve or reject."
      />
      {list.error && <ErrorState message={`Couldn't load the queue: ${list.error.message}`} onRetry={list.reload} />}
      {!shown ? (
        !list.error && <Loading />
      ) : shown.items.length === 0 ? (
        <EmptyState title="Nobody is waiting for review">New submissions appear here as soon as a doctor sends their profile.</EmptyState>
      ) : (
        <>
          <DataTable caption="Doctors waiting for review" columns={columns} rows={shown.items} rowKey={(d) => d.id} busy={list.loading} />
          <Pagination
            page={shown.page}
            pageSize={shown.page_size}
            total={shown.total}
            noun="waiting"
            onPage={(page) => query.set({ page })}
          />
        </>
      )}
    </>
  );
}

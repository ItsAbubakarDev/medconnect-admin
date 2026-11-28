"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { AccountActions } from "@/components/account-actions";
import { useShell } from "@/components/admin-shell";
import { HistoryList } from "@/components/history-list";
import { AccountBadge } from "@/components/status-badges";
import { Card, CardTitle, DetailList, EmptyState, ErrorState, Loading, PageHeader, linkClass } from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/format";
import type { FamilyMember, PatientDetail } from "@/lib/types";
import { useApi } from "@/lib/use-api";

const RELATIONS: Record<FamilyMember["relation"], string> = {
  child: "Child",
  parent: "Parent",
  spouse: "Husband or wife",
  sibling: "Brother or sister",
  other: "Other family",
};

export function PatientView() {
  const { id } = useParams<{ id: string }>();
  const validId = /^\d+$/.test(id);
  const { notify } = useShell();
  const patient = useApi<PatientDetail>(validId ? `/admin/patients/${id}` : null);

  if (!validId || patient.error?.status === 404) {
    return (
      <>
        <PageHeader title="Patient not found" back={{ href: "/patients", label: "Patients" }} />
        <EmptyState title="This patient could not be found.">The link may be wrong, or the account was removed.</EmptyState>
      </>
    );
  }

  const p = patient.data;
  if (!p) {
    return patient.error ? (
      <>
        <PageHeader title="Patient" back={{ href: "/patients", label: "Patients" }} />
        <ErrorState message={`Couldn't load this patient: ${patient.error.message}`} onRetry={patient.reload} />
      </>
    ) : (
      <Loading />
    );
  }

  const name = p.full_name ?? p.email;

  function done(message: string) {
    patient.reload();
    notify(message);
  }

  return (
    <>
      <PageHeader
        back={{ href: "/patients", label: "Patients" }}
        title={p.full_name ?? "No name given"}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <AccountBadge active={p.is_active} />
            <span className="break-words">{p.email}</span>
          </span>
        }
      />
      {patient.error && <ErrorState message={`Couldn't refresh this page: ${patient.error.message}`} onRetry={patient.reload} />}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card>
            <CardTitle>Account</CardTitle>
            <DetailList
              items={[
                { label: "Full name", value: p.full_name },
                { label: "Email", value: p.email },
                { label: "Account", value: <AccountBadge active={p.is_active} /> },
                ...(p.gender ? [{ label: "Gender", value: p.gender }] : []),
                ...(p.date_of_birth ? [{ label: "Date of birth", value: formatDate(p.date_of_birth) }] : []),
                { label: "Joined", value: formatDateTime(p.created_at) },
                { label: "Patient ID", value: <span className="font-mono">{p.id}</span> },
                { label: "User ID", value: <span className="font-mono">{p.user_id}</span> },
              ]}
            />
            <div className="mt-4">
              <AccountActions
                userId={p.user_id}
                kind="patient"
                name={name}
                isActive={p.is_active}
                upcoming={p.stats.upcoming}
                onDone={done}
                onStale={patient.reload}
              />
            </div>
          </Card>
          <Card>
            <CardTitle>Family members</CardTitle>
            {(p.family ?? []).length === 0 ? (
              <p className="text-sm text-slate-600">This account doesn&apos;t manage any family members.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {(p.family ?? []).map((m) => (
                  <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                    <span className="min-w-0">
                      <span className="font-medium text-ink">{m.full_name ?? "No name given"}</span>
                      <span className="text-sm text-slate-600">
                        {" "}
                        · {RELATIONS[m.relation]}
                        {m.date_of_birth ? ` · born ${formatDate(m.date_of_birth)}` : ""}
                        {m.gender ? ` · ${m.gender}` : ""}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 text-sm">
                      {m.archived && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Removed</span>}
                      <span className="font-mono text-xs text-slate-500">#{m.id}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardTitle>History</CardTitle>
            <HistoryList entries={p.history} />
          </Card>
        </div>
        <div className="min-w-0 space-y-4">
          <Card>
            <CardTitle>{(p.family ?? []).length > 0 ? "Appointments (whole family)" : "Appointments"}</CardTitle>
            <DetailList
              items={[
                { label: "Total", value: p.stats.appointments_total },
                { label: "Upcoming", value: p.stats.upcoming },
                { label: "Completed", value: p.stats.completed },
                { label: "Cancelled", value: p.stats.cancelled },
              ]}
            />
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <Link href={`/appointments?patient_id=${p.id}`} className={linkClass}>
                View appointments
              </Link>
              <Link href={`/audit?target_type=user&target_id=${p.user_id}`} className={linkClass}>
                Audit log
              </Link>
            </div>
          </Card>
          <p className="px-1 text-xs text-slate-500">
            Health records, prescriptions, documents and reasons for visits are never shown on the admin site.
          </p>
        </div>
      </div>
    </>
  );
}

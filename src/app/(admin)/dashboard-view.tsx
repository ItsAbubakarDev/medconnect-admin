"use client";

import Link from "next/link";

import { useShell } from "@/components/admin-shell";
import { VERIFICATION } from "@/components/status-badges";
import { ErrorState, Loading, PageHeader, Stat, focusRing } from "@/components/ui";
import { addDays, clinicDate, formatDateTime, plural, waitedFor } from "@/lib/format";
import type { VerificationStatus } from "@/lib/types";
import { useNow } from "@/lib/use-now";

const STATUS_ORDER: VerificationStatus[] = ["verified", "pending", "draft", "rejected", "suspended"];

export function DashboardView() {
  const { stats } = useShell();
  const now = useNow();
  const s = stats.data;
  const today = now === null ? null : clinicDate(now);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Where things stand on hamaradoctor." />
      {!s ? (
        stats.error ? (
          <ErrorState message={`Couldn't load the figures: ${stats.error.message}`} onRetry={stats.reload} />
        ) : (
          <Loading />
        )
      ) : (
        <div className="space-y-6">
          <Link
            href="/verification"
            data-testid="pending-card"
            className={`block rounded-xl border p-5 ${focusRing} ${
              s.doctors.pending > 0 ? "border-amber-300 bg-amber-50 hover:border-amber-500" : "border-slate-200 bg-white hover:border-brand-600"
            }`}
          >
            <p className="text-lg font-bold text-ink">
              {s.doctors.pending > 0
                ? `${plural(s.doctors.pending, "doctor")} waiting for review`
                : "No doctors waiting for review"}
            </p>
            {s.doctors.pending > 0 && s.oldest_pending_submitted_at && (
              <p className="mt-1 text-sm text-slate-700">
                Oldest waiting{" "}
                <strong className="font-semibold text-ink">{waitedFor(s.oldest_pending_submitted_at, now) ?? "…"}</strong> (submitted{" "}
                {formatDateTime(s.oldest_pending_submitted_at)})
              </p>
            )}
            <p className="mt-2 text-sm font-semibold text-brand-700">Open the verification queue →</p>
          </Link>

          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Doctors</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {STATUS_ORDER.map((status) => (
                <Stat
                  key={status}
                  label={VERIFICATION[status].label}
                  value={s.doctors[status]}
                  href={`/doctors?status=${status}`}
                  tone={status === "pending" && s.doctors.pending > 0 ? "highlight" : "plain"}
                />
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Patients and sign-ups</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat label="Patients" value={s.patients_total} href="/patients" />
              <Stat label="New doctors, last 7 days" value={s.signups_7d.doctors} />
              <Stat label="New patients, last 7 days" value={s.signups_7d.patients} />
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Appointments</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Stat
                label="Today"
                value={s.appointments_today}
                href={today ? `/appointments?date_from=${today}&date_to=${today}` : "/appointments"}
              />
              <Stat
                label="Next 7 days"
                value={s.appointments_next_7d}
                href={today ? `/appointments?date_from=${today}&date_to=${addDays(today, 7)}` : "/appointments"}
              />
            </div>
          </section>
        </div>
      )}
    </>
  );
}

"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { AccountActions } from "@/components/account-actions";
import { useShell } from "@/components/admin-shell";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { HistoryList } from "@/components/history-list";
import { AccountBadge, VerificationBadge } from "@/components/status-badges";
import {
  Alert,
  Button,
  Card,
  CardTitle,
  DetailList,
  EmptyState,
  ErrorState,
  Loading,
  Muted,
  PageHeader,
  linkClass,
} from "@/components/ui";
import { api, isStale } from "@/lib/api";
import { doctorName, fieldLabel, formatDateTime, formatFee, plural } from "@/lib/format";
import type { DoctorDetail } from "@/lib/types";
import { useApi } from "@/lib/use-api";

import { DoctorDocuments } from "./doctor-documents";
import { PmdcCheck } from "./pmdc-check";

type Dialog = "approve" | "reject" | "suspend" | "reinstate" | null;

const STATUS_TEXT: Record<DoctorDetail["verification_status"], string> = {
  draft: "The doctor hasn't submitted the profile for review yet.",
  pending: "Sent for review. Open the documents, check the PMDC register, then approve or reject.",
  verified: "Verified: patients can find and book this doctor (while the account is active).",
  rejected: "Rejected. The doctor was told why and can fix the profile and submit it again.",
  suspended: "Suspended: hidden from patients and can't be booked.",
  expired: "The PMDC registration ran out: hidden from patients until the doctor sends a renewed one and it's approved.",
};

function MissingFields({ fields }: { fields: string[] }) {
  if (fields.length === 0) return null;
  const labels = Array.from(new Set(fields.map(fieldLabel)));
  return (
    <Alert tone="warning">
      <p className="font-semibold">The profile is incomplete. Missing:</p>
      <ul className="mt-1 list-disc pl-5">
        {labels.map((label) => (
          <li key={label}>{label}</li>
        ))}
      </ul>
    </Alert>
  );
}

export function DoctorView() {
  const { id } = useParams<{ id: string }>();
  const validId = /^\d+$/.test(id);
  const { notify } = useShell();
  const doctor = useApi<DoctorDetail>(validId ? `/admin/doctors/${id}` : null);
  const [dialog, setDialog] = useState<Dialog>(null);

  if (!validId || doctor.error?.status === 404) {
    return (
      <>
        <PageHeader title="Doctor not found" back={{ href: "/doctors", label: "Doctors" }} />
        <EmptyState title="This doctor could not be found.">The link may be wrong, or the account was removed.</EmptyState>
      </>
    );
  }

  const d = doctor.data;
  if (!d) {
    return doctor.error ? (
      <>
        <PageHeader title="Doctor" back={{ href: "/doctors", label: "Doctors" }} />
        <ErrorState message={`Couldn't load this doctor: ${doctor.error.message}`} onRetry={doctor.reload} />
      </>
    ) : (
      <Loading />
    );
  }

  const name = doctorName(d.full_name);
  const upcoming = d.stats.upcoming;
  const listed = d.verification_status === "verified" && d.is_active;

  function done(message: string) {
    setDialog(null);
    doctor.reload();
    notify(message);
  }

  async function decide(action: "approve" | "reject" | "suspend" | "reinstate", body: Record<string, string>, message: string) {
    try {
      await api(`/admin/doctors/${d!.id}/${action}`, { method: "POST", body });
    } catch (e) {
      if (isStale(e)) doctor.reload(); // someone else changed it: show the current state behind the dialog
      throw e;
    }
    done(message);
  }

  const verificationActions =
    d.verification_status === "pending" ? (
      <>
        <Button onClick={() => setDialog("approve")}>Approve</Button>
        <Button variant="danger-outline" onClick={() => setDialog("reject")}>
          Reject
        </Button>
      </>
    ) : d.verification_status === "verified" ? (
      <Button variant="danger-outline" onClick={() => setDialog("suspend")}>
        Suspend
      </Button>
    ) : d.verification_status === "suspended" ? (
      <Button onClick={() => setDialog("reinstate")}>Reinstate</Button>
    ) : null;

  return (
    <>
      <PageHeader
        back={{ href: d.verification_status === "pending" ? "/verification" : "/doctors", label: d.verification_status === "pending" ? "Verification queue" : "Doctors" }}
        title={d.full_name ?? "Unnamed doctor"}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <VerificationBadge status={d.verification_status} />
            <AccountBadge active={d.is_active} />
            <span>{[d.specialty, d.city ?? (d.offers_online ? "Online only" : null)].filter(Boolean).join(" · ")}</span>
          </span>
        }
      />
      {doctor.error && (
        <ErrorState message={`Couldn't refresh this page: ${doctor.error.message}`} onRetry={doctor.reload} />
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card>
            <CardTitle>Verification</CardTitle>
            <div className="space-y-4">
              <p className="text-sm text-slate-700">{STATUS_TEXT[d.verification_status]}</p>
              <DetailList
                items={[
                  { label: "Status", value: <VerificationBadge status={d.verification_status} /> },
                  {
                    label: "Shown to patients",
                    value: listed ? "Yes" : d.verification_status === "verified" ? "No: the account is deactivated" : "No",
                  },
                  { label: "Submitted", value: d.verification_submitted_at ? formatDateTime(d.verification_submitted_at) : null },
                  { label: "Decided", value: d.verification_decided_at ? formatDateTime(d.verification_decided_at) : null },
                  ...(d.verification_note
                    ? [{ label: "Reason given", value: <span className="whitespace-pre-wrap">{d.verification_note}</span> }]
                    : []),
                ]}
              />
              <MissingFields fields={d.missing_fields} />
              <DoctorDocuments doctorId={d.id} version={d.verification_submitted_at} />
              <PmdcCheck number={d.pmdc_number} name={d.full_name} registerUrl={d.pmdc_register_url} />
              {verificationActions && <div className="flex flex-wrap gap-2">{verificationActions}</div>}
            </div>
          </Card>

          <Card>
            <CardTitle>Profile</CardTitle>
            <DetailList
              items={[
                { label: "Full name", value: d.full_name },
                { label: "Specialty", value: d.specialty },
                { label: "Qualifications", value: d.qualifications },
                { label: "Experience", value: d.experience_years !== null ? plural(d.experience_years, "year") : null },
                { label: "PMDC number", value: d.pmdc_number ? <span className="font-mono">{d.pmdc_number}</span> : null },
                { label: "Clinic", value: d.clinic_name },
                { label: "Consultation fee", value: formatFee(d.consultation_fee) },
                { label: "City", value: d.city },
                { label: "Area", value: d.area },
                { label: "Clinic address", value: d.clinic_address ? <span className="whitespace-pre-wrap">{d.clinic_address}</span> : null },
                { label: "Online consultations", value: d.offers_online ? "Yes" : "No" },
                { label: "Bio", value: d.bio ? <span className="whitespace-pre-wrap">{d.bio}</span> : null },
              ]}
            />
          </Card>

          <Card>
            <CardTitle>History</CardTitle>
            <HistoryList entries={d.history} />
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardTitle>Account</CardTitle>
            <DetailList
              items={[
                { label: "Email", value: d.email, wide: true },
                { label: "Account", value: <AccountBadge active={d.is_active} /> },
                { label: "Joined", value: formatDateTime(d.created_at) },
                { label: "Doctor ID", value: <span className="font-mono">{d.id}</span> },
                { label: "User ID", value: <span className="font-mono">{d.user_id}</span> },
              ]}
            />
            <div className="mt-4">
              <AccountActions
                userId={d.user_id}
                kind="doctor"
                name={name}
                isActive={d.is_active}
                upcoming={upcoming}
                onDone={done}
                onStale={doctor.reload}
              />
            </div>
          </Card>

          <Card>
            <CardTitle>Activity</CardTitle>
            <DetailList
              items={[
                { label: "Appointments", value: d.stats.appointments_total },
                { label: "Upcoming", value: d.stats.upcoming },
                { label: "Completed", value: d.stats.completed },
                { label: "Cancelled", value: d.stats.cancelled },
                { label: "Reviews", value: d.stats.review_count },
                {
                  label: "Average rating",
                  value: d.stats.rating_avg !== null ? `${d.stats.rating_avg.toFixed(1)} / 5` : <Muted>No reviews</Muted>,
                },
              ]}
            />
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <Link href={`/appointments?doctor_id=${d.id}`} className={linkClass}>
                View appointments
              </Link>
              <Link href={`/reviews?doctor_id=${d.id}`} className={linkClass}>
                View reviews
              </Link>
              <Link href={`/audit?target_type=doctor&target_id=${d.id}`} className={linkClass}>
                Audit log
              </Link>
            </div>
          </Card>
        </div>
      </div>

      {dialog === "approve" && (
        <ConfirmDialog
          title={`Approve ${name}?`}
          confirmLabel="Approve"
          busyLabel="Approving…"
          reason={{ required: false, label: "Note (for the audit log)" }}
          onConfirm={(note) => decide("approve", note ? { note } : {}, `${name} is verified and now shown to patients.`)}
          onClose={() => setDialog(null)}
        >
          <p>
            Approving verifies {name}: patients can find and book them, and they can issue prescriptions. Their name and PMDC number are
            locked from then on. {name} is told.
          </p>
          {d.pmdc_number && (
            <p className="font-semibold text-ink">
              Only approve after opening the documents, checking PMDC number <span className="font-mono">{d.pmdc_number}</span> on the PMDC
              register, and seeing that the name matches on both.
            </p>
          )}
          {d.missing_fields.length > 0 && (
            <p className="font-semibold text-red-700">
              The profile is missing: {Array.from(new Set(d.missing_fields.map(fieldLabel))).join(", ")}.
            </p>
          )}
        </ConfirmDialog>
      )}

      {dialog === "reject" && (
        <ConfirmDialog
          title={`Reject ${name}?`}
          confirmLabel="Reject"
          busyLabel="Rejecting…"
          tone="danger"
          reason={{ required: true, label: "Reason (shown to the doctor)", hint: "Say what to fix, e.g. the PMDC number doesn't match the name. 3–500 characters." }}
          onConfirm={(reason) => decide("reject", { reason: reason ?? "" }, `${name}'s profile was rejected. They've been told why.`)}
          onClose={() => setDialog(null)}
        >
          <p>
            Rejecting sends the profile back to {name} with your reason. They aren&apos;t shown to patients; they can fix the profile and
            submit it again.
          </p>
        </ConfirmDialog>
      )}

      {dialog === "suspend" && (
        <ConfirmDialog
          title={`Suspend ${name}?`}
          confirmLabel="Suspend"
          busyLabel="Suspending…"
          tone="danger"
          reason={{ required: true, label: "Reason (shown to the doctor)" }}
          onConfirm={(reason) => decide("suspend", { reason: reason ?? "" }, `${name} is suspended and hidden from patients.`)}
          onClose={() => setDialog(null)}
        >
          {upcoming > 0 ? (
            <p>
              Suspending hides {name} from patients and{" "}
              <strong className="text-ink">
                cancels their {plural(upcoming, "upcoming appointment")}; the {upcoming === 1 ? "patient is" : "patients are"} told.
              </strong>
            </p>
          ) : (
            <p>Suspending hides {name} from patients. They have no upcoming appointments, so none are cancelled.</p>
          )}
          <p>If you reinstate them later, cancelled appointments stay cancelled.</p>
        </ConfirmDialog>
      )}

      {dialog === "reinstate" && (
        <ConfirmDialog
          title={`Reinstate ${name}?`}
          confirmLabel="Reinstate"
          busyLabel="Reinstating…"
          reason={{ required: false, label: "Note (for the audit log)" }}
          onConfirm={(note) => decide("reinstate", note ? { note } : {}, `${name} is reinstated and shown to patients again.`)}
          onClose={() => setDialog(null)}
        >
          <p>
            Reinstating verifies {name} again: patients can find and book them
            {d.is_active ? "" : " once their account is reactivated"}. Appointments cancelled by the suspension stay cancelled. {name} is
            told.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

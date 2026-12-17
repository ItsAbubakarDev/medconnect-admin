import type { AppointmentStatus, ReviewStatus, VerificationStatus } from "@/lib/types";

import { Badge } from "./ui";
import type { BadgeTone } from "./ui";

export const VERIFICATION: Record<VerificationStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: "Draft", tone: "neutral" },
  pending: { label: "Pending review", tone: "warning" },
  verified: { label: "Verified", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  suspended: { label: "Suspended", tone: "danger" },
  expired: { label: "Registration expired", tone: "danger" },
};

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const s = VERIFICATION[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function AccountBadge({ active }: { active: boolean }) {
  return active ? <Badge tone="brand">Active</Badge> : <Badge tone="danger">Deactivated</Badge>;
}

export const APPOINTMENT: Record<AppointmentStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Awaiting confirmation", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "brand" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
};

export function AppointmentBadge({ status }: { status: AppointmentStatus }) {
  const s = APPOINTMENT[status] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  return status === "hidden" ? <Badge tone="danger">Hidden</Badge> : <Badge tone="success">Visible</Badge>;
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="whitespace-nowrap text-amber-500" aria-label={`${rating} out of 5 stars`}>
      {"★".repeat(rating)}
      <span className="text-slate-300">{"★".repeat(Math.max(0, 5 - rating))}</span>
    </span>
  );
}

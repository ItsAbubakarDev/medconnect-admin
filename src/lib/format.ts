// Appointment dates/times from the backend are naive clinic wall-clock values ("2026-10-15",
// "09:30:00") and are formatted as-is. Timestamps (created_at, decided_at, …) are instants and
// are shown in the clinic's timezone, whatever the admin's computer is set to.

export const CLINIC_TIMEZONE = process.env.NEXT_PUBLIC_CLINIC_TIMEZONE ?? "Asia/Karachi";

function utcDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** "Sat, 15 Nov 2026" from "2026-11-15". */
export function formatDate(isoDate: string): string {
  return utcDate(isoDate).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "9:30 AM" from "09:30:00". */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

/** "15 Nov 2026, 3:04 PM" (clinic time). */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: CLINIC_TIMEZONE,
  });
}

/** "15 Nov 2026" (clinic date of an instant). */
export function formatDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: CLINIC_TIMEZONE });
}

/** "3 days 4 h", "5 h 12 min", "12 min", "under a minute". */
export function formatDuration(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  if (minutes < 1) return "under a minute";
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days} ${days === 1 ? "day" : "days"}${hours ? ` ${hours} h` : ""}`;
  if (hours > 0) return `${hours} h${mins ? ` ${mins} min` : ""}`;
  return `${mins} min`;
}

/** How long ago an instant was, given the current time (null while it isn't known yet). */
export function waitedFor(iso: string | null | undefined, now: number | null): string | null {
  if (!iso || now === null) return null;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : formatDuration(now - t);
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function formatFee(fee: string | number | null): string | null {
  if (fee === null || fee === "") return null;
  return `Rs. ${Number(fee).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

/** "Dr Ahmed Raza" for messages; a placeholder when the doctor hasn't given a name yet. */
export function doctorName(name: string | null | undefined): string {
  if (!name) return "this doctor";
  return /^dr\.?\s/i.test(name) ? name : `Dr ${name}`;
}

const FIELD_LABELS: Record<string, string> = {
  full_name: "Full name",
  specialty: "Specialty",
  qualifications: "Qualifications",
  pmdc_number: "PMDC number",
  pmdc_registration_type: "PMDC registration type",
  documents: "A degree or PMDC certificate",
  practice: "Where they consult (a clinic, or online)",
  city: "City (or offers online consultations)",
  offers_online: "City (or offers online consultations)",
};

export function fieldLabel(field: string): string {
  if (FIELD_LABELS[field]) return FIELD_LABELS[field];
  const text = field.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const ACTION_LABELS: Record<string, string> = {
  "doctor.approve": "Approved doctor",
  "doctor.reject": "Rejected doctor",
  "doctor.suspend": "Suspended doctor",
  "doctor.reinstate": "Reinstated doctor",
  "doctor.bulk_approve": "Approved doctor (bulk)",
  "user.deactivate": "Deactivated account",
  "user.reactivate": "Reactivated account",
  "user.logout_everywhere": "Logged out everywhere",
  "review.hide": "Hid review",
  "review.unhide": "Unhid review",
};

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

/** The clinic's date at `nowMs` ("2026-11-15"). */
export function clinicDate(nowMs: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(nowMs);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDays(isoDate: string, days: number): string {
  const d = utcDate(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

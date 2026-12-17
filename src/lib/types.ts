// Mirrors the admin API contract (hamaradoctor-backend /admin/*). Admins never see health data:
// no medical records, prescriptions, documents, assistant chats, reasons for visit or notes.

export type VerificationStatus = "draft" | "pending" | "verified" | "rejected" | "suspended" | "expired";
export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "expired";
export type ReviewStatus = "visible" | "hidden";
export type TargetType = "doctor" | "user" | "review";

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminMe {
  id: number;
  email: string;
}

export interface AdminStats {
  doctors: Record<VerificationStatus, number>;
  patients_total: number;
  signups_7d: { doctors: number; patients: number };
  appointments_today: number;
  appointments_next_7d: number;
  oldest_pending_submitted_at: string | null;
}

/** One admin_actions row (the audit log, and the history on a doctor or patient page). */
export interface AuditEntry {
  id: number;
  admin_email: string | null; // null once the admin account is gone
  action: string; // doctor.approve, user.deactivate, review.hide, …
  target_type: TargetType | string;
  target_id: number;
  target_label: string | null;
  reason: string | null;
  details: unknown; // JSON: before/after values
  ip: string | null;
  created_at: string;
}

export interface DoctorListItem {
  id: number;
  user_id: number;
  email: string;
  full_name: string | null;
  specialty: string | null;
  city: string | null;
  pmdc_number: string | null;
  verification_status: VerificationStatus;
  verification_submitted_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface DoctorStats {
  appointments_total: number;
  completed: number;
  upcoming: number;
  cancelled: number;
  review_count: number;
  rating_avg: number | null;
}

export interface DoctorDetail {
  id: number;
  user_id: number;
  email: string;
  is_active: boolean;
  created_at: string;
  // Public profile fields.
  full_name: string | null;
  specialty: string | null;
  qualifications: string | null;
  experience_years: number | null;
  clinic_name: string | null;
  consultation_fee: string | number | null; // Decimal, serialised as a string
  bio: string | null;
  profile_image_url?: string | null;
  city: string | null;
  area: string | null;
  clinic_address: string | null;
  offers_online: boolean;
  pmdc_number: string | null;
  // Verification.
  verification_status: VerificationStatus;
  verification_note: string | null;
  verification_submitted_at: string | null;
  verification_decided_at: string | null;
  verification_decided_by?: number | null;
  missing_fields: string[];
  pmdc_register_url: string;
  stats: DoctorStats;
  history: AuditEntry[];
}

export interface PatientListItem {
  id: number;
  user_id: number;
  email: string;
  full_name: string | null;
  is_active: boolean;
  created_at: string;
  appointments_total: number; // the whole family's
  family_count: number; // family members the account holder manages
}

/** A family member on a patient account: who they are, never their health data. */
export interface FamilyMember {
  id: number;
  full_name: string | null;
  relation: "child" | "parent" | "spouse" | "sibling" | "other";
  gender: string | null;
  date_of_birth: string | null;
  archived: boolean; // removed by the account holder; their records are kept
}

export interface PatientDetail {
  id: number;
  user_id: number;
  email: string;
  full_name: string | null;
  is_active: boolean;
  created_at: string;
  gender?: string | null;
  date_of_birth?: string | null;
  stats: { appointments_total: number; completed: number; upcoming: number; cancelled: number }; // the whole family's
  history: AuditEntry[];
  family: FamilyMember[];
}

export interface ReviewItem {
  id: number;
  doctor_id: number;
  doctor_name: string | null;
  rating: number;
  comment: string | null;
  is_anonymous: boolean;
  patient_name: string | null; // null when anonymous
  status: ReviewStatus;
  hidden_reason: string | null;
  created_at: string;
}

export interface AppointmentItem {
  id: number;
  date: string; // YYYY-MM-DD, clinic wall-clock
  start_time: string; // HH:MM:SS, clinic wall-clock
  end_time: string;
  status: AppointmentStatus;
  doctor: { id: number; full_name: string | null };
  patient: { id: number; full_name: string | null };
  cancelled_by: "patient" | "doctor" | "admin" | null;
  created_at: string;
}

// ---- AI quality (GET /admin/ai-quality): how doctors judged the AI scribe. Counts only.

export interface AiLineCounts {
  lines: number;
  accepted: number;
  edited: number;
  rejected: number;
  pending: number;
  unsupported: number;
  unsupported_rejected: number;
  unverified: number; // the doctor was warned: medicines or numbers the cited lines don't contain
  unverified_rejected: number;
  edit_change_pct: number | null; // how much of an edited line the doctor changed, on average (0-100)
}

export interface AiFieldQuality extends AiLineCounts {
  field: string;
}

export interface AiModelQuality extends AiLineCounts {
  note_model: string | null;
  sessions: number;
}

export interface AiFlagCounts {
  origin: string; // rules | ai
  total: number;
  open: number;
  acknowledged: number;
  resolved: number;
  dismissed: number;
}

export interface AiQuality {
  days: number | null;
  since: string | null;
  sessions: { total: number; by_status: Record<string, number>; reviewed: number };
  by_field: AiFieldQuality[];
  by_model: AiModelQuality[];
  red_flags: AiFlagCounts[];
}

/** A file the doctor uploaded as proof (GET /admin/doctors/{id}/documents). */
export interface DoctorDocument {
  id: number;
  kind: "degree" | "pmdc_certificate" | "other";
  title: string | null;
  content_type: string;
  size_bytes: number;
  original_filename: string;
  uploaded_at: string;
}

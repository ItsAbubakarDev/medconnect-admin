"use client";

import Link from "next/link";
import { useState } from "react";

import { useShell } from "@/components/admin-shell";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ReviewBadge, Stars } from "@/components/status-badges";
import {
  Button,
  EmptyState,
  ErrorState,
  Field,
  FilterTabs,
  Loading,
  Muted,
  PageHeader,
  Pagination,
  Select,
  linkClass,
} from "@/components/ui";
import { api, isStale, queryString } from "@/lib/api";
import { doctorName, formatDateTime } from "@/lib/format";
import type { Paged, ReviewItem } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useQueryParams } from "@/lib/use-query-params";

const PAGE_SIZE = 25;

function ReviewCard({ review, onHide, onUnhide }: { review: ReviewItem; onHide: () => void; onUnhide: () => void }) {
  const r = review;
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4" data-testid="review">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Stars rating={r.rating} />
            <ReviewBadge status={r.status} />
          </div>
          <p className="text-sm text-slate-600">
            For{" "}
            <Link href={`/doctors/${r.doctor_id}`} className={linkClass}>
              {doctorName(r.doctor_name)}
            </Link>{" "}
            by {r.is_anonymous ? <span className="italic">anonymous patient</span> : (r.patient_name ?? <Muted>unknown patient</Muted>)}
            <span className="text-slate-400"> · </span>
            <span className="whitespace-nowrap">{formatDateTime(r.created_at)}</span>
          </p>
        </div>
        {r.status === "visible" ? (
          <Button size="sm" variant="danger-outline" onClick={onHide}>
            Hide
          </Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={onUnhide}>
            Unhide
          </Button>
        )}
      </div>
      {r.comment ? (
        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink">{r.comment}</p>
      ) : (
        <p className="mt-2 text-sm italic text-slate-400">No comment, rating only.</p>
      )}
      {r.status === "hidden" && r.hidden_reason && (
        <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <span className="font-semibold">Hidden because:</span> {r.hidden_reason}
        </p>
      )}
    </li>
  );
}

export function ReviewsView() {
  const query = useQueryParams();
  const { notify } = useShell();
  const status = query.get("status");
  const rating = query.get("rating");
  const doctorId = query.get("doctor_id");
  const list = useApi<Paged<ReviewItem>>(
    `/admin/reviews${queryString({ status, rating, doctor_id: doctorId, page: query.page, page_size: PAGE_SIZE })}`,
  );
  const shown = list.data ?? list.previous;
  const [dialog, setDialog] = useState<{ kind: "hide" | "unhide"; review: ReviewItem } | null>(null);

  async function act(kind: "hide" | "unhide", review: ReviewItem, reason: string | null) {
    try {
      await api(`/admin/reviews/${review.id}/${kind}`, { method: "POST", body: reason ? { reason } : {} });
    } catch (e) {
      if (isStale(e)) list.reload();
      throw e;
    }
    setDialog(null);
    list.reload();
    notify(kind === "hide" ? "The review is hidden." : "The review is visible again.");
  }

  const doctorLabel = shown?.items.find((r) => String(r.doctor_id) === doctorId)?.doctor_name;

  return (
    <>
      <PageHeader title="Reviews" subtitle="Patients' reviews of doctors. Hide one that breaks the rules; it stops counting towards the rating." />
      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <FilterTabs
            label="Review status"
            value={status}
            onChange={(value) => query.set({ status: value })}
            options={[
              { value: "", label: "All" },
              { value: "visible", label: "Visible" },
              { value: "hidden", label: "Hidden" },
            ]}
          />
          <Field label="Rating" htmlFor="review-rating" className="sm:w-44">
            <Select id="review-rating" value={rating} onChange={(e) => query.set({ rating: e.target.value })}>
              <option value="">Any rating</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "star" : "stars"}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        {doctorId && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
            Only reviews of{" "}
            <Link href={`/doctors/${doctorId}`} className={linkClass}>
              {doctorLabel ? doctorName(doctorLabel) : `doctor #${doctorId}`}
            </Link>
            <Button size="sm" variant="ghost" onClick={() => query.set({ doctor_id: null })}>
              Show all doctors
            </Button>
          </p>
        )}
      </div>

      {list.error && <ErrorState message={`Couldn't load reviews: ${list.error.message}`} onRetry={list.reload} />}
      {!shown ? (
        !list.error && <Loading />
      ) : shown.items.length === 0 ? (
        <EmptyState title="No reviews found">{status || rating || doctorId ? "Nothing matches these filters." : "No reviews yet."}</EmptyState>
      ) : (
        <>
          <ul className={`space-y-3 ${list.loading ? "opacity-60" : ""}`} aria-busy={list.loading || undefined}>
            {shown.items.map((r) => (
              <ReviewCard
                key={r.id}
                review={r}
                onHide={() => setDialog({ kind: "hide", review: r })}
                onUnhide={() => setDialog({ kind: "unhide", review: r })}
              />
            ))}
          </ul>
          <Pagination page={shown.page} pageSize={shown.page_size} total={shown.total} noun="reviews" onPage={(page) => query.set({ page })} />
        </>
      )}

      {dialog?.kind === "hide" && (
        <ConfirmDialog
          title="Hide this review?"
          confirmLabel="Hide review"
          busyLabel="Hiding…"
          tone="danger"
          reason={{ required: true, label: "Reason (kept with the review)" }}
          onConfirm={(reason) => act("hide", dialog.review, reason)}
          onClose={() => setDialog(null)}
        >
          <p>
            Hiding removes this {dialog.review.rating}-star review from {doctorName(dialog.review.doctor_name)}&apos;s profile, and it stops
            counting towards their rating. You can unhide it later.
          </p>
        </ConfirmDialog>
      )}
      {dialog?.kind === "unhide" && (
        <ConfirmDialog
          title="Unhide this review?"
          confirmLabel="Unhide review"
          busyLabel="Unhiding…"
          reason={{ required: false, label: "Reason (for the audit log)" }}
          onConfirm={(reason) => act("unhide", dialog.review, reason)}
          onClose={() => setDialog(null)}
        >
          <p>
            The review shows on {doctorName(dialog.review.doctor_name)}&apos;s profile again and counts towards their rating.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

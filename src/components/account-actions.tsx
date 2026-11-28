"use client";

import { useState } from "react";

import { api, isStale } from "@/lib/api";
import { plural } from "@/lib/format";

import { ConfirmDialog } from "./confirm-dialog";
import { Button } from "./ui";

type Dialog = "deactivate" | "reactivate" | "logout" | null;

/**
 * Deactivate / Reactivate and "Log out everywhere" for a patient's or doctor's account
 * (POST /admin/users/{user_id}/…). Each asks first and says what will happen.
 */
export function AccountActions({
  userId,
  kind,
  name,
  isActive,
  upcoming,
  onDone,
  onStale,
}: {
  userId: number;
  kind: "doctor" | "patient";
  /** As it reads in a sentence: "Dr Ahmed Raza", "Sara Khan". */
  name: string;
  isActive: boolean;
  /** Their upcoming (pending or confirmed, not started) appointments. */
  upcoming: number;
  onDone: (message: string) => void;
  /** The account changed meanwhile (the action was refused): reload what's shown. */
  onStale: () => void;
}) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const others = kind === "doctor" ? "patients" : "doctors";

  async function run(action: "deactivate" | "reactivate" | "logout-everywhere", reason: string | null, message: string) {
    try {
      await api(`/admin/users/${userId}/${action}`, { method: "POST", body: reason ? { reason } : {} });
    } catch (e) {
      if (isStale(e)) onStale();
      throw e;
    }
    setDialog(null);
    onDone(message);
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {isActive ? (
          <Button variant="danger-outline" size="sm" onClick={() => setDialog("deactivate")}>
            Deactivate account
          </Button>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setDialog("reactivate")}>
            Reactivate account
          </Button>
        )}
        <Button variant="secondary" size="sm" onClick={() => setDialog("logout")}>
          Log out everywhere
        </Button>
      </div>

      {dialog === "deactivate" && (
        <ConfirmDialog
          title={`Deactivate ${name}'s account?`}
          confirmLabel="Deactivate account"
          busyLabel="Deactivating…"
          tone="danger"
          reason={{ required: true, label: "Reason (for the audit log)" }}
          onConfirm={(reason) => run("deactivate", reason, `${name}'s account is deactivated and signed out everywhere.`)}
          onClose={() => setDialog(null)}
        >
          <p>
            Deactivating signs {name} out on every device and stops them signing in
            {kind === "doctor" ? "; they're no longer shown to patients" : ""}.
          </p>
          <p>
            {upcoming > 0 ? (
              <strong className="text-ink">
                Their {plural(upcoming, "upcoming appointment")}
                {kind === "patient" ? " (family members' included)" : ""} {upcoming === 1 ? "is" : "are"} cancelled, and the{" "}
                {others} are told.
              </strong>
            ) : (
              "They have no upcoming appointments."
            )}
          </p>
        </ConfirmDialog>
      )}

      {dialog === "reactivate" && (
        <ConfirmDialog
          title={`Reactivate ${name}'s account?`}
          confirmLabel="Reactivate account"
          busyLabel="Reactivating…"
          reason={{ required: false, label: "Reason (for the audit log)" }}
          onConfirm={(reason) => run("reactivate", reason, `${name}'s account is active again.`)}
          onClose={() => setDialog(null)}
        >
          <p>
            {name} can sign in again
            {kind === "doctor" ? ", and is shown to patients again if their profile is verified" : ""}. Appointments cancelled when the
            account was deactivated stay cancelled.
          </p>
        </ConfirmDialog>
      )}

      {dialog === "logout" && (
        <ConfirmDialog
          title={`Log ${name} out everywhere?`}
          confirmLabel="Log out everywhere"
          busyLabel="Logging out…"
          reason={{ required: false, label: "Reason (for the audit log)" }}
          onConfirm={(reason) => run("logout-everywhere", reason, `${name} is logged out on every device.`)}
          onClose={() => setDialog(null)}
        >
          <p>
            Every session of {name}&apos;s account ends straight away, on every phone and computer. Nothing else changes: they can sign in
            again with their password.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

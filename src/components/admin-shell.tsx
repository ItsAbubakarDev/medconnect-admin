"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useAuth } from "@/lib/auth";
import type { AdminStats } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import type { ApiState } from "@/lib/use-api";

import { ConfirmDialog } from "./confirm-dialog";
import { Button, focusRing } from "./ui";

// ---------------------------------------------------------------------------
// Shared by every admin page: the counts (GET /admin/stats, for the dashboard and the pending
// badge) and the success notice shown after an action.
// ---------------------------------------------------------------------------

interface ShellContextValue {
  stats: ApiState<AdminStats>;
  /** Shows a success message (after an action) until dismissed or replaced. */
  notify: (message: string) => void;
}

const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell(): ShellContextValue {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used inside <AdminShell>");
  return value;
}

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/verification", label: "Verification", badge: "pending" as const },
  { href: "/doctors", label: "Doctors" },
  { href: "/patients", label: "Patients" },
  { href: "/reviews", label: "Reviews" },
  { href: "/appointments", label: "Appointments" },
  { href: "/ai-quality", label: "AI quality" },
  { href: "/audit", label: "Audit log" },
];

function isActive(href: string, path: string | null) {
  if (!path) return false;
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
}

function NavLinks({ activePath, pending, onNavigate }: { activePath: string | null; pending: number | null; onNavigate: () => void }) {
  return NAV.map((item) => {
    const active = isActive(item.href, activePath);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium ${focusRing} ${
          active ? "bg-brand-50 text-brand-800" : "text-slate-700 hover:bg-slate-100"
        }`}
      >
        {item.label}
        {item.badge && pending !== null && pending > 0 && (
          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white" aria-label={`${pending} waiting`}>
            {pending}
          </span>
        )}
      </Link>
    );
  });
}

function Notice({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div
        role="status"
        className="pointer-events-auto flex max-w-lg items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-lg"
      >
        <span aria-hidden className="font-bold">
          ✓
        </span>
        <span className="flex-1 break-words">{message}</span>
        <button type="button" onClick={onDismiss} className={`rounded font-semibold text-emerald-800 hover:underline ${focusRing}`}>
          Dismiss
        </button>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { me, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const [notice, setNotice] = useState<{ id: number; message: string } | null>(null);
  const noticeId = useRef(0);

  const stats = useApi<AdminStats>("/admin/stats");
  const { reload } = stats;

  // Keep the counts current: every minute, and on coming back to the tab.
  useEffect(() => {
    const id = setInterval(reload, 60_000);
    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [reload]);

  // A notice goes away by itself after a while.
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice((n) => (n?.id === notice.id ? null : n)), 10_000);
    return () => clearTimeout(id);
  }, [notice]);

  const notify = useCallback(
    (message: string) => {
      noticeId.current += 1;
      setNotice({ id: noticeId.current, message });
      reload(); // an action may have changed the counts (e.g. the pending badge)
    },
    [reload],
  );

  const value = useMemo(() => ({ stats, notify }), [stats, notify]);
  const pending = stats.data?.doctors.pending ?? null;
  const close = () => setMenuOpen(false);

  const navLinks = <NavLinks activePath={pathname} pending={pending} onNavigate={close} />;

  async function handleLogout() {
    await logout();
    setConfirmingLogout(false);
    router.replace("/login");
  }

  return (
    <ShellContext.Provider value={value}>
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
          <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
            <Link href="/" className={`flex shrink-0 items-center gap-2 rounded text-base font-bold text-ink ${focusRing}`}>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-700 text-white" aria-hidden>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" />
                </svg>
              </span>
              <span>
                hamaradoctor <span className="text-brand-700">Admin</span>
              </span>
            </Link>
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <span className="hidden min-w-0 truncate text-sm text-slate-600 sm:inline" title={me?.email} data-testid="admin-email">
                {me?.email ?? ""}
              </span>
              <div className="hidden md:block">
                <Button variant="secondary" size="sm" onClick={() => setConfirmingLogout(true)}>
                  Log out
                </Button>
              </div>
              <button
                type="button"
                className={`rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-ink md:hidden ${focusRing}`}
                aria-expanded={menuOpen}
                aria-controls="admin-menu"
                onClick={() => setMenuOpen((o) => !o)}
              >
                {menuOpen ? "Close" : "Menu"}
                {!menuOpen && pending !== null && pending > 0 && (
                  <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 text-xs font-bold text-white">{pending}</span>
                )}
              </button>
            </div>
          </div>
          {menuOpen && (
            <nav id="admin-menu" aria-label="Admin" className="border-t border-slate-200 px-4 py-3 md:hidden">
              <div className="flex flex-col gap-1">{navLinks}</div>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
                <span className="min-w-0 truncate text-sm text-slate-600">{me?.email ?? ""}</span>
                <Button variant="secondary" size="sm" onClick={() => setConfirmingLogout(true)}>
                  Log out
                </Button>
              </div>
            </nav>
          )}
        </header>
        <div className="flex flex-1">
          <nav aria-label="Admin" className="hidden w-52 shrink-0 border-r border-slate-200 bg-slate-50 p-3 md:block">
            <div className="sticky top-17 flex flex-col gap-1">{navLinks}</div>
          </nav>
          <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
      {notice && <Notice key={notice.id} message={notice.message} onDismiss={() => setNotice(null)} />}
      {confirmingLogout && (
        <ConfirmDialog
          title="Log out?"
          confirmLabel="Log out"
          busyLabel="Logging out…"
          cancelLabel="Stay signed in"
          onConfirm={handleLogout}
          onClose={() => setConfirmingLogout(false)}
        >
          <p>You&apos;ll need your email and password to sign in again.</p>
        </ConfirmDialog>
      )}
    </ShellContext.Provider>
  );
}

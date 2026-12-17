"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin-shell";
import { Button, PageLoading } from "@/components/ui";
import { useAuth } from "@/lib/auth";

/**
 * Every page except /login: only for a signed-in admin. Signed out (or the session ended), the
 * browser goes to /login and comes back here afterwards. The API enforces the same rule.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { status, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Read the URL here (browser-only) rather than via usePathname(), as in the patient app.
    if (status === "anonymous") {
      const here = window.location.pathname + window.location.search;
      router.replace(here === "/" ? "/login" : `/login?next=${encodeURIComponent(here)}`);
    }
  }, [status, router]);

  if (status === "forbidden") {
    return (
      <div className="px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-ink">This account can&apos;t use the admin site</h1>
        <p className="mt-2 text-slate-600">Only hamaradoctor admin accounts can sign in here.</p>
        <Button
          className="mt-6"
          onClick={async () => {
            await logout();
            router.replace("/login");
          }}
        >
          Log out
        </Button>
      </div>
    );
  }

  if (status !== "authenticated") return <PageLoading />;

  return <AdminShell>{children}</AdminShell>;
}

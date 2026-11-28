import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="px-4 py-20 text-center">
      <p className="text-sm font-semibold text-brand-700">404</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">Page not found</h1>
      <p className="mt-2 text-slate-600">There&apos;s no admin page at this address.</p>
      <ButtonLink href="/" className="mt-6">
        Go to the dashboard
      </ButtonLink>
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/ui";

import { AuditView } from "./audit-view";

export const metadata: Metadata = { title: "Audit log" };

export default function AuditPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AuditView />
    </Suspense>
  );
}

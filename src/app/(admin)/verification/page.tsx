import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/ui";

import { VerificationView } from "./verification-view";

export const metadata: Metadata = { title: "Verification queue" };

export default function VerificationPage() {
  return (
    <Suspense fallback={<Loading />}>
      <VerificationView />
    </Suspense>
  );
}

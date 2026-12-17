import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/ui";

import { AiQualityView } from "./ai-quality-view";

export const metadata: Metadata = { title: "AI quality" };

export default function AiQualityPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AiQualityView />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/ui";

import { DoctorsView } from "./doctors-view";

export const metadata: Metadata = { title: "Doctors" };

export default function DoctorsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <DoctorsView />
    </Suspense>
  );
}

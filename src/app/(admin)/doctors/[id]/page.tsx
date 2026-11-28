import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/ui";

import { DoctorView } from "./doctor-view";

export const metadata: Metadata = { title: "Doctor" };

export default function DoctorPage() {
  return (
    <Suspense fallback={<Loading />}>
      <DoctorView />
    </Suspense>
  );
}

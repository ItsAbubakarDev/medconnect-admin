import type { Metadata } from "next";
import { Suspense } from "react";

import { Loading } from "@/components/ui";

import { PatientView } from "./patient-view";

export const metadata: Metadata = { title: "Patient" };

export default function PatientPage() {
  return (
    <Suspense fallback={<Loading />}>
      <PatientView />
    </Suspense>
  );
}

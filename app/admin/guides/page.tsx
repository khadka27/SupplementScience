"use client";

import { Suspense } from "react";
import { ContentListModule } from "@/components/admin/list/ContentListModule";

export default function AdminGuidesPage() {
  return (
    <Suspense fallback={null}>
      <ContentListModule variant="guide" />
    </Suspense>
  );
}

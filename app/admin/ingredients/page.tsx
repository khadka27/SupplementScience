"use client";

import { Suspense } from "react";
import { ContentListModule } from "@/components/admin/list/ContentListModule";

export default function AdminIngredientsPage() {
  return (
    <Suspense fallback={null}>
      <ContentListModule variant="ingredient" />
    </Suspense>
  );
}

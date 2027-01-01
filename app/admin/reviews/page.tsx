"use client";

import { Suspense } from "react";
import { ContentListModule } from "@/components/admin/list/ContentListModule";

export default function AdminReviewsPage() {
  return (
    <Suspense fallback={null}>
      <ContentListModule variant="review" />
    </Suspense>
  );
}

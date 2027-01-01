"use client";

import { Suspense } from "react";
import type { Author, Category, Tag } from "@/lib/types";
import { PostRecordForm } from "@/components/admin/forms/PostRecordForm";

interface ReviewEditorFormProps {
  authors: Author[];
  categories: Category[];
  tags: Tag[];
  initialData?: any;
}

export default function ReviewEditorForm(props: ReviewEditorFormProps) {
  return (
    <Suspense fallback={null}>
      <PostRecordForm mode="review" {...props} />
    </Suspense>
  );
}

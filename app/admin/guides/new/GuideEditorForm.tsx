"use client";

import { Suspense } from "react";
import type { Author, Category, Tag } from "@/lib/types";
import { PostRecordForm } from "@/components/admin/forms/PostRecordForm";

interface GuideEditorFormProps {
  authors: Author[];
  categories: Category[];
  tags: Tag[];
  initialData?: any;
}

export default function GuideEditorForm(props: GuideEditorFormProps) {
  return (
    <Suspense fallback={null}>
      <PostRecordForm mode="guide" {...props} />
    </Suspense>
  );
}

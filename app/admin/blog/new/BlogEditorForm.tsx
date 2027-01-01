"use client";

import { Suspense } from "react";
import type { Author, Category, Tag } from "@/lib/types";
import { PostRecordForm } from "@/components/admin/forms/PostRecordForm";

interface BlogEditorFormProps {
  authors: Author[];
  categories: Category[];
  tags: Tag[];
  initialData?: any;
  initialCategoryId?: string;
}

export default function BlogEditorForm(props: BlogEditorFormProps) {
  return (
    <Suspense fallback={null}>
      <PostRecordForm mode="blog" {...props} />
    </Suspense>
  );
}

"use client";

import { Suspense } from "react";
import type { Author, Category, Tag } from "@/lib/types";
import { PostRecordForm } from "@/components/admin/forms/PostRecordForm";

interface IngredientEditorFormProps {
  authors: Author[];
  categories: Category[];
  tags: Tag[];
  initialData?: any;
}

export default function IngredientEditorForm(props: IngredientEditorFormProps) {
  return (
    <Suspense fallback={null}>
      <PostRecordForm mode="ingredient" {...props} />
    </Suspense>
  );
}

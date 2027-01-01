"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldErrors } from "react-hook-form";
import * as z from "zod";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  RefreshCw,
  Save,
  SearchCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { Author, Category, Tag } from "@/lib/types";
import TiptapEditor from "@/components/editor/TiptapEditor";
import { ImageUpload } from "@/components/ImageUpload";
import { Checkbox } from "@/components/ui/checkbox";
import {
  GUIDE_TYPES,
  extractGuideTypeFromSlug,
  extractProductNameFromSlug,
  generatePreviewUrl,
  generateSlugForPostType,
  isValidFeaturedImageSource,
  validateSlugForPostType,
  type PostType,
} from "@/lib/admin-utils";
import {
  AdminAlert,
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
  AdminField,
  AdminPageHeader,
  AdminPanel,
  AdminSelect,
} from "@/components/admin/ui/AdminPrimitives";

const calculateReadTime = (content: string): number => {
  const text = content.replace(/<[^>]*>/g, " ");
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
};

function buildSchema(mode: PostType) {
  return z
    .object({
      title: z.string().min(5, "Title must be at least 5 characters"),
      slug: z.string().min(3, "Slug must be at least 3 characters"),
      guideType: z
        .enum(["safety-measures", "how-to-choose", "ingredients-used"])
        .optional(),
      ingredientName: z.string().optional(),
      productName: z.string().optional(),
      excerpt: z.string().optional(),
      metaTitle: z.string().optional(),
      metaDescription: z.string().optional(),
      content: z.string().min(10, "Article content must be at least 10 characters"),
      featuredImageUrl: z
        .string()
        .refine(isValidFeaturedImageSource, {
          message: "Must be a valid https:// URL or /images/ path",
        })
        .optional()
        .or(z.literal("")),
      featuredImageAlt: z.string().optional().or(z.literal("")),
      cardImageUrl: z
        .string()
        .refine(isValidFeaturedImageSource, {
          message: "Must be a valid https:// URL or /images/ path",
        })
        .optional()
        .or(z.literal("")),
      authorId: z.string().optional().or(z.literal("")),
      factCheckedById: z.string().optional().or(z.literal("")),
      reviewedById: z.string().optional().or(z.literal("")),
      categoryId: z.string().optional().or(z.literal("")),
      customAuthor: z.string().optional().or(z.literal("")),
      tagIds: z.array(z.string()),
      status: z.enum(["draft", "published"]),
    })
    .superRefine((vals, ctx) => {
      if (mode === "ingredient" && (!vals.ingredientName || vals.ingredientName.trim().length < 2)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["ingredientName"],
          message: "Ingredient name is required (at least 2 characters)",
        });
      }
      if (mode === "review") {
        if (!vals.productName || vals.productName.trim().length < 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["productName"],
            message: "Product name is required (at least 2 characters)",
          });
        }
        if (!vals.categoryId) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["categoryId"],
            message: "Category is required for product reviews",
          });
        }
      }
      const slugCheck = validateSlugForPostType(mode, vals.slug);
      if (!slugCheck.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["slug"],
          message: slugCheck.error || "Invalid slug format",
        });
      }
    });
}

type PostFormValues = z.infer<ReturnType<typeof buildSchema>>;

const MODE_META: Record<
  PostType,
  {
    singular: string;
    listHref: string;
    listLabel: string;
    titlePlaceholder: string;
  }
> = {
  blog: {
    singular: "Article",
    listHref: "/admin/blogs",
    listLabel: "All Content",
    titlePlaceholder: "e.g., Magnesium Glycinate vs. Citrate: Absorption Evidence",
  },
  guide: {
    singular: "Safety Guide",
    listHref: "/admin/guides",
    listLabel: "Safety Guides",
    titlePlaceholder: "e.g., How to Choose a Third-Party Tested Omega-3 Supplement",
  },
  ingredient: {
    singular: "Ingredient Monograph",
    listHref: "/admin/ingredients",
    listLabel: "Ingredients",
    titlePlaceholder: "e.g., Ashwagandha (Withania somnifera): Evidence & Safety",
  },
  review: {
    singular: "Product Review",
    listHref: "/admin/reviews",
    listLabel: "Product Reviews",
    titlePlaceholder: "e.g., Brand X Joint Support Review: Label & Dose Audit",
  },
};

export interface PostRecordFormProps {
  mode: PostType;
  authors: Author[];
  categories: Category[];
  tags: Tag[];
  initialData?: any;
  initialCategoryId?: string;
}

export function PostRecordForm({
  mode,
  authors,
  categories,
  tags,
  initialData,
  initialCategoryId,
}: PostRecordFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const meta = MODE_META[mode];
  const backHref =
    returnTo && returnTo.startsWith("/admin") ? returnTo : meta.listHref;

  const isEditing = Boolean(initialData?.id);
  const [isSlugLocked, setIsSlugLocked] = useState(
    isEditing && Boolean(initialData?.slug),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [validationSummary, setValidationSummary] = useState<
    Array<{ field: string; message: string }>
  >([]);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState("");
  const submitIntentRef = useRef<"draft" | "published" | null>(null);

  const schema = useMemo(() => buildSchema(mode), [mode]);

  const form = useForm<PostFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: initialData?.title || "",
      slug: initialData?.slug || "",
      guideType:
        (initialData?.slug && extractGuideTypeFromSlug(initialData.slug)) ||
        "how-to-choose",
      ingredientName:
        initialData?.ingredientName ||
        (mode === "ingredient" && initialData?.slug
          ? initialData.slug.replace(/-/g, " ")
          : ""),
      productName:
        initialData?.productName ||
        (mode === "review" && initialData?.slug
          ? extractProductNameFromSlug(initialData.slug)
          : ""),
      excerpt: initialData?.excerpt || "",
      metaTitle: initialData?.metaTitle || "",
      metaDescription: initialData?.metaDescription || "",
      content: initialData?.content || "",
      featuredImageUrl: initialData?.featuredImageUrl || "",
      featuredImageAlt: initialData?.featuredImageAlt || "",
      cardImageUrl: initialData?.cardImageUrl || "",
      tagIds:
        initialData?.tags?.map((t: any) => t.tagId || t.id).filter(Boolean) ||
        [],
      authorId: initialData?.authorId || authors[0]?.id || "",
      factCheckedById:
        authors.find((a) => a.name === initialData?.factCheckedBy)?.id || "",
      reviewedById:
        authors.find((a) => a.name === initialData?.reviewedBy)?.id || "",
      categoryId:
        initialData?.categoryId || initialCategoryId || categories[0]?.id || "",
      customAuthor: initialData?.customAuthor || "",
      status:
        initialData?.status?.toLowerCase() === "published"
          ? "published"
          : "draft",
    },
  });

  const watchedTitle = form.watch("title");
  const watchedIngredientName = form.watch("ingredientName");
  const watchedProductName = form.watch("productName");
  const watchedGuideType = form.watch("guideType");
  const watchedSlug = form.watch("slug");
  const watchedCategoryId = form.watch("categoryId");
  const watchedContent = form.watch("content");
  const watchedStatus = form.watch("status");
  const watchedTagIds = form.watch("tagIds");
  const watchedFeaturedImg = form.watch("featuredImageUrl");
  const watchedCardImg = form.watch("cardImageUrl");

  const wordCount = useMemo(() => {
    if (!watchedContent) return 0;
    return watchedContent
      .replace(/<[^>]*>/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
  }, [watchedContent]);
  const readTime = Math.max(1, Math.ceil(wordCount / 200));

  const selectedCategorySlug = useMemo(
    () => categories.find((c) => c.id === watchedCategoryId)?.slug,
    [categories, watchedCategoryId],
  );

  // Auto-generate slug ONLY in create mode (never mutate an existing slug when editing)
  useEffect(() => {
    if (isSlugLocked || isEditing) return;
    const source =
      mode === "ingredient"
        ? watchedIngredientName || watchedTitle
        : mode === "review"
          ? watchedProductName || watchedTitle
          : watchedTitle;
    if (!source?.trim()) return;
    const generated = generateSlugForPostType(
      mode,
      source,
      selectedCategorySlug,
      watchedGuideType,
    );
    if (generated) {
      form.setValue("slug", generated, { shouldValidate: false });
    }
  }, [
    isSlugLocked,
    isEditing,
    mode,
    watchedTitle,
    watchedIngredientName,
    watchedProductName,
    watchedGuideType,
    selectedCategorySlug,
    form,
  ]);

  // Warn on page unload when form has unsaved edits
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (form.formState.isDirty && !isSubmitting) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [form.formState.isDirty, isSubmitting]);

  const previewUrl = useMemo(() => {
    if (!watchedSlug) return "";
    return generatePreviewUrl(mode, watchedSlug, selectedCategorySlug);
  }, [mode, watchedSlug, selectedCategorySlug]);

  const filteredTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    if (!q) return tags;
    return tags.filter((t) => t.name.toLowerCase().includes(q));
  }, [tags, tagSearch]);

  const autoFillSeo = () => {
    const title = form.getValues("title");
    const content = form.getValues("content");
    const plain = content
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (title && !form.getValues("metaTitle")) {
      form.setValue("metaTitle", title.slice(0, 60), { shouldDirty: true });
    }
    if (plain && !form.getValues("metaDescription")) {
      form.setValue(
        "metaDescription",
        plain.slice(0, 155) + (plain.length > 155 ? "..." : ""),
        { shouldDirty: true },
      );
    }
    if (plain && !form.getValues("excerpt")) {
      form.setValue(
        "excerpt",
        plain.slice(0, 200) + (plain.length > 200 ? "..." : ""),
        { shouldDirty: true },
      );
    }
    toast.success("SEO metadata populated from title and body");
  };

  const onInvalid = (errors: FieldErrors<PostFormValues>) => {
    const entries = Object.entries(errors)
      .map(([field, err]) => ({
        field,
        message: (err?.message as string) || "Invalid value",
      }))
      .filter((e) => Boolean(e.message));
    setValidationSummary(entries);
    setSaveState("error");

    const firstKey = entries[0]?.field;
    if (firstKey) {
      const el = document.getElementById(`field-${firstKey}`);
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const performSubmit = async (values: PostFormValues) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSaveState("saving");
    setSubmitError(null);
    setValidationSummary([]);

    const finalStatus = submitIntentRef.current ?? values.status;
    submitIntentRef.current = null;

    try {
      const defaultEditorial = "SupplementDecoded Research Editorial Team";
      const factCheckedBy = values.factCheckedById
        ? authors.find((a) => a.id === values.factCheckedById)?.name ||
          defaultEditorial
        : defaultEditorial;
      const reviewedBy = values.reviewedById
        ? authors.find((a) => a.id === values.reviewedById)?.name ||
          defaultEditorial
        : defaultEditorial;

      const {
        factCheckedById: _f,
        reviewedById: _r,
        guideType: _g,
        ingredientName: _i,
        productName: _p,
        ...payload
      } = values;

      const readTimeMinutes = calculateReadTime(values.content);
      const url = isEditing
        ? `/api/admin/posts/${initialData.id}`
        : "/api/blog/posts";
      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          status: finalStatus,
          postType: initialData?.postType || mode,
          factCheckedBy,
          reviewedBy,
          readTimeMinutes,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Save failed (${response.status})`);
      }

      form.setValue("status", finalStatus, { shouldDirty: false });
      form.reset({ ...values, status: finalStatus });
      setSaveState("saved");
      toast.success(
        isEditing
          ? `${meta.singular} updated`
          : finalStatus === "published"
            ? `${meta.singular} published`
            : `${meta.singular} saved as draft`,
      );
      router.push(backHref);
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Network error while saving.";
      setSubmitError(msg);
      setSaveState("error");
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ctrl+S / Cmd+S shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        submitIntentRef.current = null;
        void form.handleSubmit(performSubmit, onInvalid)();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, isSubmitting]);

  const handleBackOrCancel = () => {
    if (form.formState.isDirty) {
      setDiscardDialogOpen(true);
    } else {
      router.push(backHref);
    }
  };

  const triggerSave = (intent: "draft" | "published") => {
    submitIntentRef.current = intent;
    void form.handleSubmit(performSubmit, onInvalid)();
  };

  const errors = form.formState.errors;

  const secondarySettingsContent = (
    <div className="space-y-4">
      {/* Publishing Status */}
      <AdminPanel title="Publishing">
        <div className="space-y-4">
          <AdminField
            id="field-status"
            label="Status"
            helper="You can also save directly as Draft or Publish using the action bar below."
          >
            <AdminSelect
              id="field-status"
              ariaLabel="Publishing status"
              value={form.watch("status") || "draft"}
              onValueChange={(v) =>
                form.setValue("status", v as "draft" | "published", {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              className="w-full"
              options={[
                { value: "draft", label: "Draft (private)" },
                { value: "published", label: "Published (live)" },
              ]}
            />
          </AdminField>

          <AdminField
            id="field-categoryId"
            label="Category"
            required={mode === "review"}
            optional={mode !== "review"}
            error={errors.categoryId?.message}
          >
            <AdminSelect
              id="field-categoryId"
              ariaLabel="Category"
              value={form.watch("categoryId") || ""}
              onValueChange={(v) =>
                form.setValue("categoryId", v, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              ariaInvalid={Boolean(errors.categoryId)}
              className="w-full"
              options={[
                { value: "", label: "Select category…" },
                ...categories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                })),
              ]}
            />
          </AdminField>

          <div
            className="flex items-center justify-between text-[12.5px] pt-2 border-t adm-num"
            style={{
              borderColor: "var(--adm-border)",
              color: "var(--adm-text-secondary)",
            }}
          >
            <span>{wordCount.toLocaleString("en-US")} words</span>
            <span>{readTime} min read</span>
          </div>
        </div>
      </AdminPanel>

      {/* Author & Editorial Credits */}
      <AdminPanel title="Authorship & Review">
        <div className="space-y-3.5">
          <AdminField id="field-authorId" label="Author" optional>
            <AdminSelect
              id="field-authorId"
              ariaLabel="Author"
              value={form.watch("authorId") || ""}
              onValueChange={(v) =>
                form.setValue("authorId", v, { shouldDirty: true })
              }
              className="w-full"
              options={[
                { value: "", label: "Default Editorial Team" },
                ...authors.map((a) => ({ value: a.id, label: a.name })),
              ]}
            />
          </AdminField>

          <AdminField id="field-reviewedById" label="Reviewed by" optional>
            <AdminSelect
              id="field-reviewedById"
              ariaLabel="Reviewed by"
              value={form.watch("reviewedById") || ""}
              onValueChange={(v) =>
                form.setValue("reviewedById", v, { shouldDirty: true })
              }
              className="w-full"
              options={[
                {
                  value: "",
                  label: "SupplementDecoded Research Editorial Team",
                },
                ...authors.map((a) => ({ value: a.id, label: a.name })),
              ]}
            />
          </AdminField>

          <AdminField id="field-factCheckedById" label="Fact-checked by" optional>
            <AdminSelect
              id="field-factCheckedById"
              ariaLabel="Fact-checked by"
              value={form.watch("factCheckedById") || ""}
              onValueChange={(v) =>
                form.setValue("factCheckedById", v, { shouldDirty: true })
              }
              className="w-full"
              options={[
                {
                  value: "",
                  label: "SupplementDecoded Research Editorial Team",
                },
                ...authors.map((a) => ({ value: a.id, label: a.name })),
              ]}
            />
          </AdminField>
        </div>
      </AdminPanel>

      {/* Cover Media */}
      <AdminPanel title="Media">
        <div className="space-y-4">
          <AdminField
            id="field-featuredImageUrl"
            label="Featured Image"
            optional
            error={errors.featuredImageUrl?.message}
          >
            <ImageUpload
              value={watchedFeaturedImg || ""}
              onChange={(url) =>
                form.setValue("featuredImageUrl", url, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
          </AdminField>

          <AdminField
            id="field-featuredImageAlt"
            label="Featured Image Alt Text"
            optional
            helper="Describe the visual for screen readers and SEO."
          >
            <input
              id="field-featuredImageAlt"
              type="text"
              {...form.register("featuredImageAlt")}
              placeholder="e.g., Ashwagandha standardized root extract bottle"
              className="adm-input w-full px-3"
            />
          </AdminField>

          <AdminField
            id="field-cardImageUrl"
            label="Card Thumbnail Override"
            optional
            error={errors.cardImageUrl?.message}
          >
            <ImageUpload
              value={watchedCardImg || ""}
              onChange={(url) =>
                form.setValue("cardImageUrl", url, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
          </AdminField>
        </div>
      </AdminPanel>

      {/* Tags Multi-Select */}
      <AdminPanel title="Tags">
        <div className="space-y-2.5">
          <input
            type="search"
            value={tagSearch}
            onChange={(e) => setTagSearch(e.target.value)}
            placeholder="Filter tags…"
            aria-label="Filter tags"
            className="adm-input w-full px-3 text-[13px]"
          />
          <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
            {filteredTags.length === 0 ? (
              <p
                className="text-[12.5px] m-0 py-2"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                No matching tags.
              </p>
            ) : (
              filteredTags.map((tag) => {
                const checked = watchedTagIds.includes(tag.id);
                return (
                  <label
                    key={tag.id}
                    className="flex items-center gap-2 px-2 py-1 rounded-[var(--adm-radius-ctrl)] hover:bg-[var(--adm-hover)] cursor-pointer text-[13px]"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(next) => {
                        const updated = next
                          ? [...watchedTagIds, tag.id]
                          : watchedTagIds.filter((id) => id !== tag.id);
                        form.setValue("tagIds", updated, { shouldDirty: true });
                      }}
                    />
                    <span style={{ color: "var(--adm-text)" }}>{tag.name}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      </AdminPanel>
    </div>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitIntentRef.current = null;
        void form.handleSubmit(performSubmit, onInvalid)();
      }}
      noValidate
      className="pb-24"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleBackOrCancel}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline cursor-pointer bg-transparent border-0 p-0"
          style={{ color: "var(--adm-text-secondary)" }}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to {meta.listLabel}</span>
        </button>

        <div className="flex items-center gap-2 text-[12.5px]">
          {form.formState.isDirty && (
            <AdminBadge variant="warning" dot>
              Unsaved changes
            </AdminBadge>
          )}
          {saveState === "saved" && !form.formState.isDirty && (
            <AdminBadge variant="success" dot>
              Saved
            </AdminBadge>
          )}
          {isEditing && initialData?.slug && (
            <a
              href={`/admin/content/${initialData.slug}?returnTo=${encodeURIComponent(backHref)}`}
              className="adm-btn adm-btn-ghost adm-btn-sm no-underline"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Details</span>
            </a>
          )}
        </div>
      </div>

      <AdminPageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: meta.listLabel, href: backHref },
          { label: isEditing ? `Edit ${meta.singular}` : `New ${meta.singular}` },
        ]}
        title={isEditing ? `Edit ${meta.singular}` : `Create ${meta.singular}`}
        meta={
          <AdminBadge
            variant={watchedStatus === "published" ? "success" : "warning"}
            dot
          >
            {watchedStatus === "published" ? "Published" : "Draft"}
          </AdminBadge>
        }
        secondaryActions={
          <AdminButton
            variant="outline"
            size="sm"
            onClick={autoFillSeo}
          >
            <SearchCheck className="h-4 w-4" aria-hidden="true" />
            <span>Auto-Fill SEO</span>
          </AdminButton>
        }
      />

      {/* Validation Error Summary */}
      {validationSummary.length > 0 && (
        <AdminAlert
          variant="danger"
          title={`Please resolve ${validationSummary.length} validation ${
            validationSummary.length === 1 ? "issue" : "issues"
          }`}
          className="mb-5"
        >
          <ul className="m-0 pl-4 space-y-1">
            {validationSummary.map((item) => (
              <li key={item.field}>
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(`field-${item.field}`);
                    el?.focus();
                    el?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className="underline font-medium text-left bg-transparent border-0 p-0 cursor-pointer text-current"
                >
                  {item.message}
                </button>
              </li>
            ))}
          </ul>
        </AdminAlert>
      )}

      {submitError && (
        <AdminAlert variant="danger" title="Could not save record" className="mb-5">
          {submitError}
        </AdminAlert>
      )}

      {/* Main Split Editorial Layout: Flexible Writing Column + 320px Rail on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-5 items-start">
        <div className="min-w-0 space-y-5">
          {/* Core Identity Panel */}
          <AdminPanel title="Core Content">
            <div className="space-y-4">
              {mode === "guide" && (
                <AdminField id="field-guideType" label="Guide Format" required>
                  <AdminSelect
                    id="field-guideType"
                    ariaLabel="Guide format"
                    value={form.watch("guideType") || "safety-measures"}
                    onValueChange={(v) =>
                      form.setValue(
                        "guideType",
                        v as
                          | "safety-measures"
                          | "how-to-choose"
                          | "ingredients-used",
                        { shouldDirty: true, shouldValidate: true },
                      )
                    }
                    className="w-full"
                    options={GUIDE_TYPES.map((g) => ({
                      value: g.value,
                      label: g.label,
                    }))}
                  />
                </AdminField>
              )}

              {mode === "ingredient" && (
                <AdminField
                  id="field-ingredientName"
                  label="Ingredient Name"
                  required
                  helper="Used to generate the canonical /ingredients/ slug."
                  error={errors.ingredientName?.message}
                >
                  <input
                    id="field-ingredientName"
                    type="text"
                    {...form.register("ingredientName")}
                    aria-invalid={Boolean(errors.ingredientName)}
                    placeholder="e.g., Ashwagandha"
                    className="adm-input w-full px-3"
                  />
                </AdminField>
              )}

              {mode === "review" && (
                <AdminField
                  id="field-productName"
                  label="Product Name"
                  required
                  helper="Review slugs automatically end with -review."
                  error={errors.productName?.message}
                >
                  <input
                    id="field-productName"
                    type="text"
                    {...form.register("productName")}
                    aria-invalid={Boolean(errors.productName)}
                    placeholder="e.g., GlycoHarmony"
                    className="adm-input w-full px-3"
                  />
                </AdminField>
              )}

              <AdminField
                id="field-title"
                label="Headline"
                required
                error={errors.title?.message}
              >
                <input
                  id="field-title"
                  type="text"
                  {...form.register("title")}
                  aria-invalid={Boolean(errors.title)}
                  placeholder={meta.titlePlaceholder}
                  className="adm-input w-full px-3 font-medium"
                />
              </AdminField>

              <AdminField
                id="field-slug"
                label="URL Slug"
                required
                helper={
                  isEditing
                    ? `Existing slug is locked during edits to prevent broken links. Preview path: ${previewUrl || `/${watchedSlug}`}`
                    : `Preview path: ${previewUrl || `/${watchedSlug || "..."}`}`
                }
                error={errors.slug?.message}
              >
                <div className="flex items-center gap-2">
                  <input
                    id="field-slug"
                    type="text"
                    {...form.register("slug", {
                      onChange: () => setIsSlugLocked(true),
                    })}
                    aria-invalid={Boolean(errors.slug)}
                    className="adm-input w-full px-3 font-mono text-[13px]"
                  />
                  {!isEditing && isSlugLocked && (
                    <AdminButton
                      variant="outline"
                      size="icon"
                      onClick={() => setIsSlugLocked(false)}
                      aria-label="Re-sync slug from title"
                      title="Re-sync slug from title"
                    >
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    </AdminButton>
                  )}
                </div>
              </AdminField>

              <AdminField
                id="field-excerpt"
                label="Summary / Excerpt"
                optional
                helper="Displayed in article headers, cards, and search results."
              >
                <textarea
                  id="field-excerpt"
                  rows={3}
                  {...form.register("excerpt")}
                  placeholder="Concise summary of the clinical evidence and takeaway…"
                  className="adm-input w-full px-3 py-2.5 resize-y min-h-[84px]"
                />
              </AdminField>
            </div>
          </AdminPanel>

          {/* Rich Text Body Panel */}
          <AdminPanel
            title="Article Body"
            description="Formatting, headings, tables, citations, and media links are preserved verbatim."
          >
            <AdminField
              id="field-content"
              label="Content"
              required
              error={errors.content?.message}
            >
              <div
                id="field-content"
                tabIndex={-1}
                className="rounded-[var(--adm-radius-ctrl)] border overflow-hidden"
                style={{
                  borderColor: errors.content
                    ? "var(--adm-danger-text)"
                    : "var(--adm-input-border)",
                }}
              >
                <TiptapEditor
                  content={watchedContent || ""}
                  onChange={(html) =>
                    form.setValue("content", html, {
                      shouldDirty: true,
                      shouldValidate: Boolean(errors.content),
                    })
                  }
                />
              </div>
            </AdminField>
          </AdminPanel>

          {/* SEO & Search Metadata Panel */}
          <AdminPanel
            title="Search & Social Metadata"
            description="Optional overrides for search engines and OpenGraph cards."
          >
            <div className="space-y-4">
              <AdminField
                id="field-metaTitle"
                label="Meta Title"
                optional
                helper={`${(form.watch("metaTitle") || "").length}/60 recommended characters`}
              >
                <input
                  id="field-metaTitle"
                  type="text"
                  {...form.register("metaTitle")}
                  placeholder="Leave blank to inherit headline"
                  className="adm-input w-full px-3"
                />
              </AdminField>

              <AdminField
                id="field-metaDescription"
                label="Meta Description"
                optional
                helper={`${(form.watch("metaDescription") || "").length}/155 recommended characters`}
              >
                <textarea
                  id="field-metaDescription"
                  rows={2}
                  {...form.register("metaDescription")}
                  placeholder="Leave blank to inherit excerpt"
                  className="adm-input w-full px-3 py-2 resize-y"
                />
              </AdminField>
            </div>
          </AdminPanel>

          {/* Mobile Collapsible Disclosure for Secondary Settings (< 1024px) */}
          <div className="lg:hidden">
            <details className="adm-panel overflow-hidden group">
              <summary
                className="flex items-center justify-between px-4 py-3.5 cursor-pointer font-semibold text-[14.5px] list-none"
                style={{ color: "var(--adm-text)" }}
              >
                <span>Publishing, Authorship, Media &amp; Tags</span>
                <ChevronDown
                  className="h-4 w-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div
                className="p-4 border-t"
                style={{ borderColor: "var(--adm-border)" }}
              >
                {secondarySettingsContent}
              </div>
            </details>
          </div>
        </div>

        {/* Desktop Secondary Rail (>= 1024px) */}
        <aside
          aria-label="Record settings"
          className="hidden lg:block min-w-0"
        >
          {secondarySettingsContent}
        </aside>
      </div>

      {/* Single Persistent Sticky Action Bar with Safe-Area Clearance */}
      <div
        className="sticky bottom-0 z-20 mt-6 -mx-4 md:-mx-6 lg:-mx-8 px-4 md:px-6 lg:px-8 py-3 border-t flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundColor: "var(--adm-surface)",
          borderColor: "var(--adm-border)",
          paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
        }}
      >
        <div className="flex items-center gap-2">
          <AdminButton
            variant="ghost"
            size="sm"
            onClick={handleBackOrCancel}
            disabled={isSubmitting}
          >
            Cancel
          </AdminButton>
          <span
            className="hidden sm:inline text-[12.5px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            {isSubmitting
              ? "Saving changes…"
              : form.formState.isDirty
                ? "You have unsaved edits"
                : "All changes up to date"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AdminButton
            variant="outline"
            loading={isSubmitting && submitIntentRef.current === "draft"}
            disabled={isSubmitting}
            onClick={() => triggerSave("draft")}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>Save Draft</span>
          </AdminButton>
          <AdminButton
            variant="primary"
            loading={isSubmitting && submitIntentRef.current === "published"}
            disabled={isSubmitting}
            onClick={() => triggerSave("published")}
          >
            {watchedStatus === "published" ? (
              <Save className="h-4 w-4" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isEditing && watchedStatus === "published" ? "Update Published" : "Publish"}</span>
          </AdminButton>
        </div>
      </div>

      <AdminConfirmDialog
        open={discardDialogOpen}
        onOpenChange={setDiscardDialogOpen}
        title="Discard unsaved changes?"
        description="You have edited fields that have not been saved yet. Leaving this page will lose those changes."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setDiscardDialogOpen(false);
          router.push(backHref);
        }}
      />
    </form>
  );
}

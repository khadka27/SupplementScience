"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  FlaskConical,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminLayout";
import {
  AdminBadge,
  AdminConfirmDialog,
  AdminPageHeader,
  AdminSelect,
} from "@/components/admin/ui/AdminPrimitives";
import {
  AdminDataList,
  type ActiveFilterChip,
  type AdminColumn,
  type BulkActionItem,
  type RowActionItem,
} from "./AdminDataList";

export interface ContentRecord {
  id: string;
  title: string;
  slug: string;
  postType: string;
  excerpt?: string | null;
  status: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  author: { name: string; slug?: string } | null;
  category: { id?: string; name: string; slug?: string } | null;
}

export type ContentModuleVariant = "all" | "guide" | "ingredient" | "review";

interface ContentListModuleProps {
  variant: ContentModuleVariant;
}

const MODULE_META: Record<
  ContentModuleVariant,
  {
    moduleKey: string;
    title: string;
    description: string;
    breadcrumbLabel: string;
    createLabel: string;
    createHref: string;
    emptyTitle: string;
    emptyDescription: string;
  }
> = {
  all: {
    moduleKey: "content_all",
    title: "All Content",
    description:
      "Manage clinical articles, safety guides, ingredient monographs, and product reviews.",
    breadcrumbLabel: "All Content",
    createLabel: "New Article",
    createHref: "/admin/blog/new",
    emptyTitle: "No content published yet",
    emptyDescription:
      "Create your first article, monograph, guide, or review to populate the editorial library.",
  },
  guide: {
    moduleKey: "content_guides",
    title: "Safety Guides",
    description:
      "Consumer safety protocols, dosage references, and evidence-led buying guides.",
    breadcrumbLabel: "Safety Guides",
    createLabel: "New Safety Guide",
    createHref: "/admin/guides/new",
    emptyTitle: "No safety guides yet",
    emptyDescription:
      "Draft your first safety or evaluation guide to help readers navigate supplements safely.",
  },
  ingredient: {
    moduleKey: "content_ingredients",
    title: "Clinical Ingredients",
    description:
      "Standalone ingredient monographs with human RCT analysis, dosage ranges, and interactions.",
    breadcrumbLabel: "Ingredients",
    createLabel: "New Ingredient",
    createHref: "/admin/ingredients/new",
    emptyTitle: "No ingredient monographs yet",
    emptyDescription:
      "Index your first supplement ingredient monograph with clinical references.",
  },
  review: {
    moduleKey: "content_reviews",
    title: "Product Reviews",
    description:
      "Independent product evaluations, label audits, and safety recalls.",
    breadcrumbLabel: "Product Reviews",
    createLabel: "New Product Review",
    createHref: "/admin/reviews/new",
    emptyTitle: "No product reviews yet",
    emptyDescription:
      "Publish your first independent product review or safety evaluation.",
  },
};

export function getPublicPostHref(post: ContentRecord): string {
  const type = (post.postType || "blog").toLowerCase();
  if (type === "guide") return `/guides/${post.slug}`;
  if (type === "ingredient") return `/ingredients/${post.slug}`;
  if (post.category?.slug) return `/${post.category.slug}/${post.slug}`;
  return `/${post.slug}`;
}

export function getEditPostHref(
  post: ContentRecord,
  returnTo?: string,
): string {
  const type = (post.postType || "blog").toLowerCase();
  const base =
    type === "guide"
      ? `/admin/guides/${post.slug}`
      : type === "ingredient"
        ? `/admin/ingredients/${post.slug}`
        : type === "review"
          ? `/admin/reviews/${post.slug}`
          : `/admin/blog/${post.slug}`;
  return returnTo ? `${base}?returnTo=${encodeURIComponent(returnTo)}` : base;
}

function getTypeLabel(postType: string): {
  label: string;
  icon: React.ReactNode;
} {
  const t = (postType || "blog").toLowerCase();
  if (t === "guide")
    return { label: "Guide", icon: <BookOpen className="h-3 w-3" /> };
  if (t === "ingredient")
    return { label: "Ingredient", icon: <FlaskConical className="h-3 w-3" /> };
  if (t === "review")
    return { label: "Review", icon: <Star className="h-3 w-3" /> };
  return { label: "Article", icon: <FileText className="h-3 w-3" /> };
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ContentListModule({ variant }: ContentListModuleProps) {
  const meta = MODULE_META[variant];
  const router = useRouter();
  const pathname = usePathname() || "/admin/blogs";
  const searchParams = useSearchParams();

  // URL-synced list state
  const searchQuery = searchParams.get("q") || "";
  const statusFilter = (searchParams.get("status") || "all").toLowerCase();
  const categoryFilter = searchParams.get("category") || "all";
  const typeFilter =
    variant === "all" ? (searchParams.get("type") || "all").toLowerCase() : variant;
  const sortKey = searchParams.get("sort") || "updatedAt";
  const sortDir =
    (searchParams.get("dir") as "asc" | "desc" | null) === "asc"
      ? "asc"
      : "desc";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [posts, setPosts] = useState<ContentRecord[]>([]);
  const [categories, setCategories] = useState<
    Array<{ id: string; name: string; slug: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    items: ContentRecord[];
    submitting: boolean;
  } | null>(null);

  const currentListUrl = useMemo(() => {
    const qs = searchParams.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }, [pathname, searchParams]);

  const updateUrlParams = useCallback(
    (patch: Record<string, string | null>, resetPage = true) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (!v || v === "all") params.delete(k);
        else params.set(k, v);
      }
      if (resetPage) params.delete("page");
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const fetchListData = useCallback(
    async (background = false) => {
      try {
        if (background) setRefreshing(true);
        else setLoading(true);
        setError(null);

        const endpoint =
          variant === "all"
            ? "/api/blog/posts"
            : `/api/blog/posts?postType=${encodeURIComponent(variant)}`;

        const [postsRes, catsRes] = await Promise.all([
          fetch(endpoint),
          fetch("/api/admin/categories"),
        ]);

        if (!postsRes.ok) {
          throw new Error(`Could not load records (${postsRes.status})`);
        }
        const postsJson: ContentRecord[] = await postsRes.json();
        setPosts(postsJson || []);

        if (catsRes.ok) {
          const catsJson = await catsRes.json();
          setCategories(catsJson || []);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load content records.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [variant],
  );

  useEffect(() => {
    void fetchListData(false);
  }, [fetchListData]);

  // Status tab counts (respecting type filter if on All Content)
  const postsInScope = useMemo(() => {
    if (variant !== "all" || typeFilter === "all") return posts;
    return posts.filter(
      (p) => (p.postType || "blog").toLowerCase() === typeFilter,
    );
  }, [posts, variant, typeFilter]);

  const statusTabs = useMemo(
    () => [
      { value: "all", label: "All", count: postsInScope.length },
      {
        value: "published",
        label: "Published",
        count: postsInScope.filter((p) => p.status === "PUBLISHED").length,
      },
      {
        value: "draft",
        label: "Drafts",
        count: postsInScope.filter((p) => p.status !== "PUBLISHED").length,
      },
    ],
    [postsInScope],
  );

  const filteredPosts = useMemo(() => {
    let list = postsInScope;

    if (statusFilter === "published") {
      list = list.filter((p) => p.status === "PUBLISHED");
    } else if (statusFilter === "draft") {
      list = list.filter((p) => p.status !== "PUBLISHED");
    }

    if (categoryFilter !== "all") {
      list = list.filter(
        (p) =>
          p.category?.slug?.toLowerCase() === categoryFilter.toLowerCase() ||
          p.category?.id === categoryFilter,
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.excerpt || "").toLowerCase().includes(q) ||
          (p.author?.name || "").toLowerCase().includes(q) ||
          (p.category?.name || "").toLowerCase().includes(q),
      );
    }

    return list;
  }, [postsInScope, statusFilter, categoryFilter, searchQuery]);

  // Mutations
  const handleStatusUpdate = async (
    records: ContentRecord[],
    nextStatus: "PUBLISHED" | "DRAFT",
  ) => {
    let succeeded = 0;
    for (const rec of records) {
      const res = await fetch(`/api/admin/posts/${rec.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) succeeded++;
    }
    if (succeeded > 0) {
      const updatedIds = new Set(records.map((r) => r.id));
      setPosts((prev) =>
        prev.map((p) =>
          updatedIds.has(p.id) ? { ...p, status: nextStatus } : p,
        ),
      );
      toast.success(
        succeeded === 1
          ? nextStatus === "PUBLISHED"
            ? "Record published"
            : "Record moved to draft"
          : `${succeeded} records updated`,
      );
    } else {
      toast.error("Could not update status");
    }
  };

  const executeConfirmedDelete = async () => {
    if (!confirmDelete) return;
    setConfirmDelete((prev) => (prev ? { ...prev, submitting: true } : null));
    try {
      let deleted = 0;
      for (const rec of confirmDelete.items) {
        const res = await fetch(`/api/admin/posts/${rec.id}`, {
          method: "DELETE",
        });
        if (res.ok) deleted++;
      }
      if (deleted > 0) {
        const deletedIds = new Set(confirmDelete.items.map((r) => r.id));
        setPosts((prev) => prev.filter((p) => !deletedIds.has(p.id)));
        toast.success(
          deleted === 1 ? "Record deleted" : `${deleted} records deleted`,
        );
      } else {
        toast.error("Failed to delete record");
      }
      setConfirmDelete(null);
    } catch {
      toast.error("Network error while deleting");
      setConfirmDelete((prev) =>
        prev ? { ...prev, submitting: false } : null,
      );
    }
  };

  const columns: AdminColumn<ContentRecord>[] = useMemo(() => {
    const base: AdminColumn<ContentRecord>[] = [
      {
        id: "title",
        header: "Title",
        required: true,
        sortable: true,
        sortValue: (row) => row.title,
        render: (row) => (
          <div className="min-w-0 max-w-[380px]">
            <Link
              href={`/admin/content/${row.slug}?returnTo=${encodeURIComponent(currentListUrl)}`}
              className="font-semibold hover:underline block truncate no-underline"
              style={{ color: "var(--adm-text)" }}
            >
              {row.title}
            </Link>
            <p
              className="text-[12px] truncate m-0 mt-0.5"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              /{row.slug}
            </p>
          </div>
        ),
      },
      ...(variant === "all"
        ? [
            {
              id: "type",
              header: "Type",
              sortable: true,
              sortValue: (row: ContentRecord) => row.postType || "blog",
              render: (row: ContentRecord) => {
                const t = getTypeLabel(row.postType);
                return (
                  <AdminBadge variant="info" icon={t.icon}>
                    {t.label}
                  </AdminBadge>
                );
              },
            },
          ]
        : []),
      {
        id: "category",
        header: "Category",
        sortable: true,
        sortValue: (row) => row.category?.name || "",
        render: (row) => (
          <span
            className="text-[13px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            {row.category?.name || "Uncategorized"}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        sortable: true,
        sortValue: (row) => row.status,
        render: (row) => (
          <AdminBadge
            variant={row.status === "PUBLISHED" ? "success" : "warning"}
            icon={
              row.status === "PUBLISHED" ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <Clock className="h-3 w-3" />
              )
            }
          >
            {row.status === "PUBLISHED" ? "Published" : "Draft"}
          </AdminBadge>
        ),
      },
      {
        id: "author",
        header: "Author",
        defaultHidden: true,
        sortable: true,
        sortValue: (row) => row.author?.name || "",
        render: (row) => (
          <span
            className="text-[13px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            {row.author?.name || "Editorial Team"}
          </span>
        ),
      },
      {
        id: "views",
        header: "Views",
        align: "right",
        sortable: true,
        sortValue: (row) => row.viewCount || 0,
        render: (row) => (
          <span className="text-[13px] font-medium">
            {(row.viewCount || 0).toLocaleString("en-US")}
          </span>
        ),
      },
      {
        id: "updatedAt",
        header: "Updated",
        align: "right",
        sortable: true,
        sortValue: (row) => new Date(row.updatedAt || row.createdAt).getTime(),
        render: (row) => (
          <span
            className="text-[13px] whitespace-nowrap"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            {formatDate(row.updatedAt || row.createdAt)}
          </span>
        ),
      },
    ];
    return base;
  }, [variant, currentListUrl]);

  const rowActions: RowActionItem<ContentRecord>[] = useMemo(
    () => [
      {
        id: "view",
        label: "View details & preview",
        icon: <Eye className="h-4 w-4" aria-hidden="true" />,
        href: (row) =>
          `/admin/content/${row.slug}?returnTo=${encodeURIComponent(currentListUrl)}`,
      },
      {
        id: "edit",
        label: "Edit record",
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        href: (row) => getEditPostHref(row, currentListUrl),
      },
      {
        id: "live",
        label: "Open live page",
        icon: <ExternalLink className="h-4 w-4" aria-hidden="true" />,
        href: (row) => getPublicPostHref(row),
        external: true,
        hidden: (row) => row.status !== "PUBLISHED",
      },
      {
        id: "copy-url",
        label: "Copy public URL",
        icon: <Copy className="h-4 w-4" aria-hidden="true" />,
        onSelect: (row) => {
          const url = `${window.location.origin}${getPublicPostHref(row)}`;
          void navigator.clipboard.writeText(url);
          toast.success("Public URL copied");
        },
      },
      {
        id: "publish",
        label: "Publish",
        icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
        hidden: (row) => row.status === "PUBLISHED",
        onSelect: (row) => void handleStatusUpdate([row], "PUBLISHED"),
        separatorBefore: true,
      },
      {
        id: "unpublish",
        label: "Move to draft",
        icon: <Clock className="h-4 w-4" aria-hidden="true" />,
        hidden: (row) => row.status !== "PUBLISHED",
        onSelect: (row) => void handleStatusUpdate([row], "DRAFT"),
        separatorBefore: true,
      },
      {
        id: "delete",
        label: "Delete",
        icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
        destructive: true,
        separatorBefore: true,
        onSelect: (row) =>
          setConfirmDelete({ items: [row], submitting: false }),
      },
    ],
    [currentListUrl],
  );

  const bulkActions: BulkActionItem<ContentRecord>[] = useMemo(
    () => [
      {
        id: "bulk-publish",
        label: "Publish",
        icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
        onAction: (items) => handleStatusUpdate(items, "PUBLISHED"),
      },
      {
        id: "bulk-draft",
        label: "Move to draft",
        icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
        onAction: (items) => handleStatusUpdate(items, "DRAFT"),
      },
      {
        id: "bulk-delete",
        label: "Delete",
        icon: <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />,
        destructive: true,
        onAction: (items) => setConfirmDelete({ items, submitting: false }),
      },
    ],
    [],
  );

  const activeFilters: ActiveFilterChip[] = useMemo(() => {
    const chips: ActiveFilterChip[] = [];
    if (variant === "all" && typeFilter !== "all") {
      chips.push({
        id: "type",
        label: `Type: ${getTypeLabel(typeFilter).label}`,
        onRemove: () => updateUrlParams({ type: null }),
      });
    }
    if (categoryFilter !== "all") {
      const cat = categories.find(
        (c) => c.slug === categoryFilter || c.id === categoryFilter,
      );
      chips.push({
        id: "category",
        label: `Category: ${cat?.name || categoryFilter}`,
        onRemove: () => updateUrlParams({ category: null }),
      });
    }
    if (statusFilter !== "all") {
      chips.push({
        id: "status",
        label: `Status: ${statusFilter === "published" ? "Published" : "Draft"}`,
        onRemove: () => updateUrlParams({ status: null }),
      });
    }
    return chips;
  }, [variant, typeFilter, categoryFilter, statusFilter, categories, updateUrlParams]);

  const filterControls = (
    <>
      {variant === "all" && (
        <div className="flex flex-col md:flex-row md:items-center gap-1.5">
          <label htmlFor="filter-type" className="text-[12.5px] font-medium md:sr-only">
            Content Type
          </label>
          <AdminSelect
            id="filter-type"
            ariaLabel="Filter by content type"
            value={typeFilter}
            onValueChange={(v) => updateUrlParams({ type: v })}
            className="w-full md:w-[164px]"
            options={[
              { value: "all", label: "All types" },
              { value: "blog", label: "Articles" },
              { value: "ingredient", label: "Ingredients" },
              { value: "guide", label: "Safety Guides" },
              { value: "review", label: "Product Reviews" },
            ]}
          />
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center gap-1.5">
        <label htmlFor="filter-category" className="text-[12.5px] font-medium md:sr-only">
          Category
        </label>
        <AdminSelect
          id="filter-category"
          ariaLabel="Filter by category"
          value={categoryFilter}
          onValueChange={(v) => updateUrlParams({ category: v })}
          className="w-full md:w-[196px]"
          options={[
            { value: "all", label: "All categories" },
            ...categories.map((cat) => ({
              value: cat.slug,
              label: cat.name,
            })),
          ]}
        />
      </div>
    </>
  );

  return (
    <AdminShell>
      <AdminPageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Content" },
          { label: meta.breadcrumbLabel },
        ]}
        title={meta.title}
        count={filteredPosts.length}
        description={meta.description}
        primaryAction={
          <Link
            href={meta.createHref}
            className="adm-btn adm-btn-primary no-underline"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{meta.createLabel}</span>
          </Link>
        }
      />

      <AdminDataList<ContentRecord>
        moduleKey={meta.moduleKey}
        rows={filteredPosts}
        totalUnfilteredCount={posts.length}
        getRowId={(r) => r.id}
        getRecordName={(r) => r.title}
        columns={columns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onRetry={() => void fetchListData(false)}
        onRefresh={() => void fetchListData(true)}
        statusTabs={statusTabs}
        activeStatusTab={statusFilter}
        onStatusTabChange={(val) => updateUrlParams({ status: val })}
        searchQuery={searchQuery}
        onSearchChange={(val) => updateUrlParams({ q: val || null })}
        searchPlaceholder={`Search ${meta.title.toLowerCase()}…`}
        filterControls={filterControls}
        activeFilters={activeFilters}
        onClearAllFilters={() =>
          updateUrlParams({
            q: null,
            status: null,
            category: null,
            type: null,
          })
        }
        sortKey={sortKey}
        sortDir={sortDir}
        onSortChange={(k, d) =>
          updateUrlParams({ sort: k, dir: d }, false)
        }
        page={page}
        onPageChange={(nextPage) =>
          updateUrlParams({ page: nextPage <= 1 ? null : String(nextPage) }, false)
        }
        emptyStateTitle={meta.emptyTitle}
        emptyStateDescription={meta.emptyDescription}
        emptyStateAction={
          <Link
            href={meta.createHref}
            className="adm-btn adm-btn-primary no-underline"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{meta.createLabel}</span>
          </Link>
        }
        renderMobileCard={(row, actionsNode, checkboxNode) => {
          const t = getTypeLabel(row.postType);
          return (
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  {checkboxNode && <div className="pt-0.5">{checkboxNode}</div>}
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/content/${row.slug}?returnTo=${encodeURIComponent(currentListUrl)}`}
                      className="font-semibold text-[15px] leading-snug hover:underline block no-underline"
                      style={{ color: "var(--adm-text)" }}
                    >
                      {row.title}
                    </Link>
                    <p
                      className="text-[12.5px] truncate m-0 mt-0.5"
                      style={{ color: "var(--adm-text-secondary)" }}
                    >
                      {row.category?.name || "Uncategorized"} ·{" "}
                      {row.author?.name || "Editorial Team"}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">{actionsNode}</div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <AdminBadge
                    variant={row.status === "PUBLISHED" ? "success" : "warning"}
                    dot
                  >
                    {row.status === "PUBLISHED" ? "Published" : "Draft"}
                  </AdminBadge>
                  {variant === "all" && (
                    <AdminBadge variant="info" icon={t.icon}>
                      {t.label}
                    </AdminBadge>
                  )}
                </div>
                <span
                  className="text-[12px] adm-num"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  {(row.viewCount || 0).toLocaleString("en-US")} views ·{" "}
                  {formatDate(row.updatedAt || row.createdAt)}
                </span>
              </div>
            </div>
          );
        }}
      />

      <AdminConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
        title={
          confirmDelete && confirmDelete.items.length > 1
            ? `Delete ${confirmDelete.items.length} records?`
            : `Delete “${confirmDelete?.items[0]?.title || "record"}”?`
        }
        description="This permanently deletes the selected record(s) from the database and cannot be undone."
        confirmLabel={
          confirmDelete && confirmDelete.items.length > 1
            ? `Delete ${confirmDelete.items.length} records`
            : "Delete record"
        }
        loading={Boolean(confirmDelete?.submitting)}
        onConfirm={executeConfirmedDelete}
      />
    </AdminShell>
  );
}

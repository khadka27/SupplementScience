"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Folder,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminLayout";
import {
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
  AdminField,
  AdminPageHeader,
  AdminSwitch,
} from "@/components/admin/ui/AdminPrimitives";
import {
  AdminDataList,
  type AdminColumn,
  type RowActionItem,
} from "@/components/admin/list/AdminDataList";
import { ImageUpload } from "@/components/ImageUpload";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  imageUrl: string | null;
  isHub: boolean;
  postCount: number;
  _count?: { posts: number };
  createdAt: string;
  updatedAt: string;
}

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default function CategoriesManagementPage() {
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncingCounts, setSyncingCounts] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<CategoryRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    metaTitle: "",
    metaDescription: "",
    imageUrl: "",
    isHub: false,
  });

  const fetchCategories = useCallback(async (background = false) => {
    try {
      if (background) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await fetch("/api/admin/categories");
      if (!res.ok) throw new Error(`Failed to fetch categories (${res.status})`);
      const data = await res.json();
      setCategories(data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load categories.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchCategories(false);
  }, [fetchCategories]);

  const handleSyncCounts = async () => {
    setSyncingCounts(true);
    try {
      const res = await fetch("/api/admin/categories/sync-counts", {
        method: "POST",
      });
      if (!res.ok) throw new Error("Sync failed");
      toast.success("Category post counts synchronized");
      await fetchCategories(true);
    } catch {
      toast.error("Failed to sync category counts");
    } finally {
      setSyncingCounts(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setFormErrors({});
    setFormData({
      name: "",
      slug: "",
      description: "",
      metaTitle: "",
      metaDescription: "",
      imageUrl: "",
      isHub: false,
    });
    setDialogOpen(true);
  };

  const openEdit = (cat: CategoryRecord) => {
    setEditing(cat);
    setFormErrors({});
    setFormData({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
      metaTitle: cat.metaTitle || "",
      metaDescription: cat.metaDescription || "",
      imageUrl: cat.imageUrl || "",
      isHub: Boolean(cat.isHub),
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Name is required";
    if (!formData.slug.trim()) errs.slug = "Slug is required";
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSubmitting(true);
    setFormErrors({});
    try {
      const url = editing
        ? `/api/admin/categories/${editing.id}`
        : "/api/admin/categories";
      const res = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save category");
      toast.success(editing ? "Category updated" : "Category created");
      setDialogOpen(false);
      await fetchCategories(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save category");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete category");
      toast.success("Category deleted");
      setDeleteTarget(null);
      await fetchCategories(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete category",
      );
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q),
    );
  }, [categories, searchQuery]);

  const getCount = (c: CategoryRecord) => c._count?.posts ?? c.postCount ?? 0;

  const columns: AdminColumn<CategoryRecord>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Category",
        required: true,
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div className="min-w-0 max-w-[320px]">
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="font-semibold hover:underline text-left bg-transparent border-0 p-0 cursor-pointer block truncate max-w-full"
              style={{ color: "var(--adm-text)" }}
            >
              {r.name}
            </button>
            <span
              className="text-[12px] font-mono block truncate"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              {r.isHub ? `/${r.slug}` : `/category/${r.slug}`}
            </span>
          </div>
        ),
      },
      {
        id: "description",
        header: "Description",
        render: (r) => (
          <span
            className="text-[13px] line-clamp-2 max-w-[340px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            {r.description || "No description"}
          </span>
        ),
      },
      {
        id: "routing",
        header: "Route Mode",
        sortable: true,
        sortValue: (r) => (r.isHub ? "Hub" : "Archive"),
        render: (r) => (
          <AdminBadge variant={r.isHub ? "info" : "neutral"} dot>
            {r.isHub ? "Root Hub" : "Category Archive"}
          </AdminBadge>
        ),
      },
      {
        id: "posts",
        header: "Posts",
        align: "right",
        sortable: true,
        sortValue: (r) => getCount(r),
        render: (r) => (
          <Link
            href={`/admin/blogs?category=${encodeURIComponent(r.slug)}`}
            className="font-semibold hover:underline no-underline"
            style={{ color: "var(--adm-accent)" }}
          >
            {getCount(r)}
          </Link>
        ),
      },
    ],
    [],
  );

  const rowActions: RowActionItem<CategoryRecord>[] = useMemo(
    () => [
      {
        id: "edit",
        label: "Edit category",
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        onSelect: openEdit,
      },
      {
        id: "posts",
        label: "View assigned posts",
        icon: <Folder className="h-4 w-4" aria-hidden="true" />,
        href: (r) => `/admin/blogs?category=${encodeURIComponent(r.slug)}`,
      },
      {
        id: "public",
        label: "Open public page",
        icon: <ExternalLink className="h-4 w-4" aria-hidden="true" />,
        href: (r) => (r.isHub ? `/${r.slug}` : `/category/${r.slug}`),
        external: true,
      },
      {
        id: "delete",
        label: "Delete",
        icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
        destructive: true,
        separatorBefore: true,
        onSelect: (r) => setDeleteTarget(r),
      },
    ],
    [],
  );

  return (
    <AdminShell>
      <AdminPageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Taxonomy" },
          { label: "Categories" },
        ]}
        title="Categories"
        count={filtered.length}
        description="Manage health topics, archive copy, SEO metadata, and hub routing."
        secondaryActions={
          <AdminButton
            variant="outline"
            size="sm"
            loading={syncingCounts}
            onClick={handleSyncCounts}
          >
            {!syncingCounts && (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Sync Counts</span>
          </AdminButton>
        }
        primaryAction={
          <AdminButton onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Category</span>
          </AdminButton>
        }
      />

      <AdminDataList<CategoryRecord>
        moduleKey="taxonomy_categories"
        rows={filtered}
        totalUnfilteredCount={categories.length}
        getRowId={(r) => r.id}
        getRecordName={(r) => r.name}
        columns={columns}
        rowActions={rowActions}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onRetry={() => void fetchCategories(false)}
        onRefresh={() => void fetchCategories(true)}
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search categories…"
        onClearAllFilters={() => {
          setSearchQuery("");
          setPage(1);
        }}
        sortKey={sortKey}
        sortDir={sortDir}
        onSortChange={(k, d) => {
          setSortKey(k);
          setSortDir(d);
        }}
        page={page}
        onPageChange={setPage}
        emptyStateTitle="No categories yet"
        emptyStateDescription="Create your first health topic category to organize guides and monographs."
        emptyStateAction={
          <AdminButton onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Category
          </AdminButton>
        }
        renderMobileCard={(row, actions) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => openEdit(row)}
                  className="font-semibold text-[15px] hover:underline text-left bg-transparent border-0 p-0 cursor-pointer"
                  style={{ color: "var(--adm-text)" }}
                >
                  {row.name}
                </button>
                <p
                  className="text-[12px] font-mono m-0"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  {row.isHub ? `/${row.slug}` : `/category/${row.slug}`}
                </p>
              </div>
              {actions}
            </div>
            {row.description && (
              <p
                className="text-[13px] m-0"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                {row.description}
              </p>
            )}
            <div className="flex items-center justify-between pt-1">
              <AdminBadge variant={row.isHub ? "info" : "neutral"} dot>
                {row.isHub ? "Root Hub" : "Category Archive"}
              </AdminBadge>
              <span
                className="text-[12.5px] font-semibold adm-num"
                style={{ color: "var(--adm-accent)" }}
              >
                {getCount(row)} {getCount(row) === 1 ? "post" : "posts"}
              </span>
            </div>
          </div>
        )}
      />

      {/* Create / Edit Category Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-xl max-h-[90vh] overflow-y-auto"
          style={{
            backgroundColor: "var(--adm-surface)",
            borderColor: "var(--adm-border)",
            borderRadius: "var(--adm-radius-dialog)",
            color: "var(--adm-text)",
          }}
        >
          <DialogHeader>
            <DialogTitle style={{ color: "var(--adm-text)" }}>
              {editing ? `Edit “${editing.name}”` : "Create Category"}
            </DialogTitle>
            <DialogDescription style={{ color: "var(--adm-text-secondary)" }}>
              Configure display name, route slug, editorial description, and SEO overrides.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AdminField
              id="cat-name"
              label="Category Name"
              required
              error={formErrors.name}
            >
              <input
                id="cat-name"
                type="text"
                value={formData.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setFormData((prev) => ({
                    ...prev,
                    name,
                    slug: editing ? prev.slug : slugify(name),
                  }));
                }}
                aria-invalid={Boolean(formErrors.name)}
                className="adm-input w-full px-3"
              />
            </AdminField>

            <AdminField
              id="cat-slug"
              label="URL Slug"
              required
              helper={
                editing
                  ? "Changing an existing slug changes public URLs."
                  : "Auto-generated from name."
              }
              error={formErrors.slug}
            >
              <input
                id="cat-slug"
                type="text"
                value={formData.slug}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, slug: e.target.value }))
                }
                aria-invalid={Boolean(formErrors.slug)}
                className="adm-input w-full px-3 font-mono text-[13px]"
              />
            </AdminField>

            <AdminField id="cat-desc" label="Description" optional>
              <textarea
                id="cat-desc"
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Plain-language summary displayed on the /category index…"
                className="adm-input w-full px-3 py-2 resize-y"
              />
            </AdminField>

            <div
              className="flex items-center justify-between gap-4 p-3 border"
              style={{
                borderRadius: "var(--adm-radius-ctrl)",
                borderColor: "var(--adm-border)",
                backgroundColor: "var(--adm-subtle)",
              }}
            >
              <label htmlFor="cat-is-hub" className="cursor-pointer flex-1 min-w-0">
                <strong
                  className="block text-[13px]"
                  style={{ color: "var(--adm-text)" }}
                >
                  Serve as Root Hub Page
                </strong>
                <span
                  className="block text-[12px]"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  Routes to /{formData.slug || "slug"} instead of /category/
                  {formData.slug || "slug"}.
                </span>
              </label>
              <AdminSwitch
                id="cat-is-hub"
                checked={formData.isHub}
                onCheckedChange={(v) =>
                  setFormData((prev) => ({ ...prev, isHub: v }))
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminField id="cat-meta-title" label="Meta Title" optional>
                <input
                  id="cat-meta-title"
                  type="text"
                  value={formData.metaTitle}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      metaTitle: e.target.value,
                    }))
                  }
                  className="adm-input w-full px-3"
                />
              </AdminField>
              <AdminField id="cat-meta-desc" label="Meta Description" optional>
                <input
                  id="cat-meta-desc"
                  type="text"
                  value={formData.metaDescription}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      metaDescription: e.target.value,
                    }))
                  }
                  className="adm-input w-full px-3"
                />
              </AdminField>
            </div>

            <AdminField id="cat-image" label="Cover Image" optional>
              <ImageUpload
                value={formData.imageUrl}
                onChange={(url) =>
                  setFormData((prev) => ({ ...prev, imageUrl: url }))
                }
              />
            </AdminField>

            <DialogFooter className="gap-2 pt-2">
              <AdminButton
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={submitting}
              >
                Cancel
              </AdminButton>
              <AdminButton type="submit" loading={submitting}>
                {editing ? "Save Changes" : "Create Category"}
              </AdminButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete category “${deleteTarget?.name || ""}”?`}
        description="Deleting a category removes it permanently. Categories with existing posts may be rejected by the server."
        confirmLabel="Delete category"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </AdminShell>
  );
}

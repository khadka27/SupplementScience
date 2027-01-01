"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminLayout";
import {
  AdminButton,
  AdminConfirmDialog,
  AdminField,
  AdminPageHeader,
} from "@/components/admin/ui/AdminPrimitives";
import {
  AdminDataList,
  type AdminColumn,
  type RowActionItem,
} from "@/components/admin/list/AdminDataList";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface TagRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  postCount: number;
  createdAt: string;
  updatedAt: string;
}

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default function TagsManagementPage() {
  const [tags, setTags] = useState<TagRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TagRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TagRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
  });

  const fetchTags = useCallback(async (background = false) => {
    try {
      if (background) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await fetch("/api/admin/tags");
      if (!res.ok) throw new Error(`Failed to fetch tags (${res.status})`);
      setTags((await res.json()) || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load tags.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchTags(false);
  }, [fetchTags]);

  const openCreate = () => {
    setEditing(null);
    setFormData({ name: "", slug: "", description: "" });
    setDialogOpen(true);
  };

  const openEdit = (tag: TagRecord) => {
    setEditing(tag);
    setFormData({
      name: tag.name,
      slug: tag.slug,
      description: tag.description || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.slug.trim()) {
      toast.error("Name and slug are required");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(
        editing ? `/api/admin/tags/${editing.id}` : "/api/admin/tags",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save tag");
      toast.success(editing ? "Tag updated" : "Tag created");
      setDialogOpen(false);
      await fetchTags(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save tag");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/tags/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete tag");
      toast.success("Tag deleted");
      setDeleteTarget(null);
      await fetchTags(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete tag");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tags;
    return tags.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q),
    );
  }, [tags, searchQuery]);

  const columns: AdminColumn<TagRecord>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Tag",
        required: true,
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="font-semibold hover:underline text-left bg-transparent border-0 p-0 cursor-pointer block"
              style={{ color: "var(--adm-text)" }}
            >
              {r.name}
            </button>
            <span
              className="text-[12px] font-mono"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              /tag/{r.slug}
            </span>
          </div>
        ),
      },
      {
        id: "description",
        header: "Description",
        render: (r) => (
          <span
            className="text-[13px] line-clamp-2 max-w-[380px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            {r.description || "—"}
          </span>
        ),
      },
      {
        id: "postCount",
        header: "Tagged Posts",
        align: "right",
        sortable: true,
        sortValue: (r) => r.postCount || 0,
        render: (r) => <span className="font-semibold">{r.postCount || 0}</span>,
      },
    ],
    [],
  );

  const rowActions: RowActionItem<TagRecord>[] = useMemo(
    () => [
      {
        id: "edit",
        label: "Edit tag",
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        onSelect: openEdit,
      },
      {
        id: "public",
        label: "Open public tag archive",
        icon: <ExternalLink className="h-4 w-4" aria-hidden="true" />,
        href: (r) => `/tag/${r.slug}`,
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
          { label: "Tags & Topics" },
        ]}
        title="Tags & Topics"
        count={filtered.length}
        description="Manage cross-cutting compound tags and internal topic links."
        primaryAction={
          <AdminButton onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Tag</span>
          </AdminButton>
        }
      />

      <AdminDataList<TagRecord>
        moduleKey="taxonomy_tags"
        rows={filtered}
        totalUnfilteredCount={tags.length}
        getRowId={(r) => r.id}
        getRecordName={(r) => r.name}
        columns={columns}
        rowActions={rowActions}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onRetry={() => void fetchTags(false)}
        onRefresh={() => void fetchTags(true)}
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search tags…"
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
        emptyStateTitle="No tags created yet"
        emptyStateDescription="Add topic or ingredient tags to connect related monographs across the library."
        emptyStateAction={
          <AdminButton onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Tag
          </AdminButton>
        }
        renderMobileCard={(row, actions) => (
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
                className="text-[12px] font-mono m-0 mt-0.5"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                /tag/{row.slug} · {row.postCount || 0} posts
              </p>
            </div>
            {actions}
          </div>
        )}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-md"
          style={{
            backgroundColor: "var(--adm-surface)",
            borderColor: "var(--adm-border)",
            borderRadius: "var(--adm-radius-dialog)",
            color: "var(--adm-text)",
          }}
        >
          <DialogHeader>
            <DialogTitle style={{ color: "var(--adm-text)" }}>
              {editing ? `Edit “${editing.name}”` : "Create Tag"}
            </DialogTitle>
            <DialogDescription style={{ color: "var(--adm-text-secondary)" }}>
              Tags connect related ingredients and safety topics.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <AdminField id="tag-name" label="Tag Name" required>
              <input
                id="tag-name"
                type="text"
                required
                value={formData.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setFormData((p) => ({
                    ...p,
                    name,
                    slug: editing ? p.slug : slugify(name),
                  }));
                }}
                className="adm-input w-full px-3"
              />
            </AdminField>
            <AdminField id="tag-slug" label="Slug" required>
              <input
                id="tag-slug"
                type="text"
                required
                value={formData.slug}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, slug: e.target.value }))
                }
                className="adm-input w-full px-3 font-mono text-[13px]"
              />
            </AdminField>
            <AdminField id="tag-desc" label="Description" optional>
              <textarea
                id="tag-desc"
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, description: e.target.value }))
                }
                className="adm-input w-full px-3 py-2 resize-y"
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
                {editing ? "Save Changes" : "Create Tag"}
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
        title={`Delete tag “${deleteTarget?.name || ""}”?`}
        description="This removes the tag and unlinks it from associated articles."
        confirmLabel="Delete tag"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </AdminShell>
  );
}

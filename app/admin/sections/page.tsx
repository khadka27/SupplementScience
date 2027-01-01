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
import { ImageUpload } from "@/components/ImageUpload";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SectionRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  imageUrl: string | null;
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

export default function SectionsManagementPage() {
  const [sections, setSections] = useState<SectionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SectionRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SectionRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    metaTitle: "",
    metaDescription: "",
    imageUrl: "",
  });

  const fetchSections = useCallback(async (background = false) => {
    try {
      if (background) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await fetch("/api/admin/sections");
      if (!res.ok) throw new Error(`Failed to fetch sections (${res.status})`);
      setSections((await res.json()) || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sections.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchSections(false);
  }, [fetchSections]);

  const openCreate = () => {
    setEditing(null);
    setFormData({
      name: "",
      slug: "",
      description: "",
      metaTitle: "",
      metaDescription: "",
      imageUrl: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (sec: SectionRecord) => {
    setEditing(sec);
    setFormData({
      name: sec.name,
      slug: sec.slug,
      description: sec.description || "",
      metaTitle: sec.metaTitle || "",
      metaDescription: sec.metaDescription || "",
      imageUrl: sec.imageUrl || "",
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
        editing ? `/api/admin/sections/${editing.id}` : "/api/admin/sections",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save section");
      toast.success(editing ? "Section updated" : "Section created");
      setDialogOpen(false);
      await fetchSections(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save section");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/sections/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete section");
      toast.success("Section deleted");
      setDeleteTarget(null);
      await fetchSections(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete section");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        (s.description || "").toLowerCase().includes(q),
    );
  }, [sections, searchQuery]);

  const columns: AdminColumn<SectionRecord>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Section",
        required: true,
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => openEdit(r)}
              className="font-semibold hover:underline text-left bg-transparent border-0 p-0 cursor-pointer block truncate"
              style={{ color: "var(--adm-text)" }}
            >
              {r.name}
            </button>
            <span
              className="text-[12px] font-mono"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              /{r.slug}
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
            {r.description || "No description"}
          </span>
        ),
      },
      {
        id: "postCount",
        header: "Posts",
        align: "right",
        sortable: true,
        sortValue: (r) => r.postCount || 0,
        render: (r) => <span className="font-semibold">{r.postCount || 0}</span>,
      },
    ],
    [],
  );

  const rowActions: RowActionItem<SectionRecord>[] = useMemo(
    () => [
      {
        id: "edit",
        label: "Edit section",
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        onSelect: openEdit,
      },
      {
        id: "live",
        label: "Open hub page",
        icon: <ExternalLink className="h-4 w-4" aria-hidden="true" />,
        href: (r) => `/${r.slug}`,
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
          { label: "Content Sections" },
        ]}
        title="Content Sections"
        count={filtered.length}
        description="Manage root-level editorial hub landing pages and taxonomy pillars."
        primaryAction={
          <AdminButton onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Section</span>
          </AdminButton>
        }
      />

      <AdminDataList<SectionRecord>
        moduleKey="taxonomy_sections"
        rows={filtered}
        totalUnfilteredCount={sections.length}
        getRowId={(r) => r.id}
        getRecordName={(r) => r.name}
        columns={columns}
        rowActions={rowActions}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onRetry={() => void fetchSections(false)}
        onRefresh={() => void fetchSections(true)}
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search sections…"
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
        emptyStateTitle="No content sections configured"
        emptyStateDescription="Create a hub section to group related guides under a root landing URL."
        emptyStateAction={
          <AdminButton onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Section
          </AdminButton>
        }
        renderMobileCard={(row, actions) => (
          <div className="space-y-1.5">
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
                  /{row.slug} · {row.postCount || 0} posts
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
          </div>
        )}
      />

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
              {editing ? `Edit “${editing.name}”` : "Create Content Section"}
            </DialogTitle>
            <DialogDescription style={{ color: "var(--adm-text-secondary)" }}>
              Hub sections render at /{"{slug}"} on the public website.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <AdminField id="sec-name" label="Section Name" required>
              <input
                id="sec-name"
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
            <AdminField id="sec-slug" label="Slug" required>
              <input
                id="sec-slug"
                type="text"
                required
                value={formData.slug}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, slug: e.target.value }))
                }
                className="adm-input w-full px-3 font-mono text-[13px]"
              />
            </AdminField>
            <AdminField id="sec-desc" label="Description" optional>
              <textarea
                id="sec-desc"
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, description: e.target.value }))
                }
                className="adm-input w-full px-3 py-2 resize-y"
              />
            </AdminField>
            <AdminField id="sec-image" label="Cover Image" optional>
              <ImageUpload
                value={formData.imageUrl}
                onChange={(url) =>
                  setFormData((p) => ({ ...p, imageUrl: url }))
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
                {editing ? "Save Changes" : "Create Section"}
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
        title={`Delete section “${deleteTarget?.name || ""}”?`}
        description="This permanently removes the content section hub."
        confirmLabel="Delete section"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </AdminShell>
  );
}

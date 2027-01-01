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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface AuthorRecord {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  expertise: string | null;
  qualification: string | null;
  avatarUrl: string | null;
  email: string | null;
  socialLinks: any;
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

export default function AuthorsManagementPage() {
  const [authors, setAuthors] = useState<AuthorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AuthorRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AuthorRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    bio: "",
    expertise: "",
    qualification: "",
    avatarUrl: "",
    email: "",
    twitter: "",
    linkedin: "",
    website: "",
  });

  const fetchAuthors = useCallback(async (background = false) => {
    try {
      if (background) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await fetch("/api/admin/authors");
      if (!res.ok) throw new Error(`Failed to fetch authors (${res.status})`);
      setAuthors((await res.json()) || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load authors.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchAuthors(false);
  }, [fetchAuthors]);

  const openCreate = () => {
    setEditing(null);
    setFormData({
      name: "",
      slug: "",
      bio: "",
      expertise: "",
      qualification: "",
      avatarUrl: "",
      email: "",
      twitter: "",
      linkedin: "",
      website: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (author: AuthorRecord) => {
    setEditing(author);
    const links = author.socialLinks || {};
    setFormData({
      name: author.name,
      slug: author.slug,
      bio: author.bio || "",
      expertise: author.expertise || "",
      qualification: author.qualification || "",
      avatarUrl: author.avatarUrl || "",
      email: author.email || "",
      twitter: links.twitter || "",
      linkedin: links.linkedin || "",
      website: links.website || "",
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
      const socialLinks: Record<string, string> = {};
      if (formData.twitter.trim()) socialLinks.twitter = formData.twitter.trim();
      if (formData.linkedin.trim())
        socialLinks.linkedin = formData.linkedin.trim();
      if (formData.website.trim()) socialLinks.website = formData.website.trim();

      const res = await fetch(
        editing ? `/api/admin/authors/${editing.id}` : "/api/admin/authors",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.name,
            slug: formData.slug,
            bio: formData.bio,
            expertise: formData.expertise,
            qualification: formData.qualification,
            avatarUrl: formData.avatarUrl,
            email: formData.email,
            socialLinks,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save author");
      toast.success(editing ? "Author updated" : "Author created");
      setDialogOpen(false);
      await fetchAuthors(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save author");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/authors/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete author");
      toast.success("Author deleted");
      setDeleteTarget(null);
      await fetchAuthors(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete author");
    } finally {
      setDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return authors;
    return authors.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        (a.qualification || "").toLowerCase().includes(q) ||
        (a.expertise || "").toLowerCase().includes(q),
    );
  }, [authors, searchQuery]);

  const columns: AdminColumn<AuthorRecord>[] = useMemo(
    () => [
      {
        id: "name",
        header: "Author",
        required: true,
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-8 w-8 rounded-full shrink-0">
              {r.avatarUrl && <AvatarImage src={r.avatarUrl} alt={r.name} />}
              <AvatarFallback
                className="text-xs font-bold"
                style={{
                  backgroundColor: "var(--adm-accent-soft)",
                  color: "var(--adm-accent-soft-text)",
                }}
              >
                {r.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => openEdit(r)}
                className="font-semibold hover:underline text-left bg-transparent border-0 p-0 cursor-pointer block truncate max-w-[260px]"
                style={{ color: "var(--adm-text)" }}
              >
                {r.name}
              </button>
              <span
                className="text-[12px] font-mono block truncate"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                /author/{r.slug}
              </span>
            </div>
          </div>
        ),
      },
      {
        id: "qualification",
        header: "Role & Expertise",
        render: (r) => (
          <div className="min-w-0 max-w-[280px]">
            <p className="text-[13px] m-0 truncate" style={{ color: "var(--adm-text)" }}>
              {r.qualification || "Editorial Contributor"}
            </p>
            {r.expertise && (
              <p
                className="text-[12px] m-0 truncate"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                {r.expertise}
              </p>
            )}
          </div>
        ),
      },
      {
        id: "posts",
        header: "Articles",
        align: "right",
        sortable: true,
        sortValue: (r) => r._count?.posts || 0,
        render: (r) => (
          <span className="font-semibold">{r._count?.posts || 0}</span>
        ),
      },
    ],
    [],
  );

  const rowActions: RowActionItem<AuthorRecord>[] = useMemo(
    () => [
      {
        id: "edit",
        label: "Edit author",
        icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
        onSelect: openEdit,
      },
      {
        id: "public",
        label: "Open author profile",
        icon: <ExternalLink className="h-4 w-4" aria-hidden="true" />,
        href: (r) => `/author/${r.slug}`,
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
          { label: "Audience & Team" },
          { label: "Authors" },
        ]}
        title="Authors & Reviewers"
        count={filtered.length}
        description="Maintain verified author profiles, qualifications, biographies, and attributions."
        primaryAction={
          <AdminButton onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Author</span>
          </AdminButton>
        }
      />

      <AdminDataList<AuthorRecord>
        moduleKey="people_authors"
        rows={filtered}
        totalUnfilteredCount={authors.length}
        getRowId={(r) => r.id}
        getRecordName={(r) => r.name}
        columns={columns}
        rowActions={rowActions}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onRetry={() => void fetchAuthors(false)}
        onRefresh={() => void fetchAuthors(true)}
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search authors or expertise…"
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
        emptyStateTitle="No authors added yet"
        emptyStateDescription="Create an author or editorial team profile for article attribution."
        emptyStateAction={
          <AdminButton onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Author
          </AdminButton>
        }
        renderMobileCard={(row, actions) => (
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <Avatar className="h-9 w-9 rounded-full shrink-0">
                {row.avatarUrl && <AvatarImage src={row.avatarUrl} alt={row.name} />}
                <AvatarFallback
                  className="text-xs font-bold"
                  style={{
                    backgroundColor: "var(--adm-accent-soft)",
                    color: "var(--adm-accent-soft-text)",
                  }}
                >
                  {row.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => openEdit(row)}
                  className="font-semibold text-[15px] hover:underline text-left bg-transparent border-0 p-0 cursor-pointer block"
                  style={{ color: "var(--adm-text)" }}
                >
                  {row.name}
                </button>
                <p
                  className="text-[12.5px] m-0"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  {row.qualification || "Editorial Contributor"} ·{" "}
                  {row._count?.posts || 0} articles
                </p>
              </div>
            </div>
            {actions}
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
              {editing ? `Edit “${editing.name}”` : "Create Author Profile"}
            </DialogTitle>
            <DialogDescription style={{ color: "var(--adm-text-secondary)" }}>
              Published on bylines and /author/{"{slug}"} profile pages.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminField id="auth-name" label="Full Name" required>
                <input
                  id="auth-name"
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
              <AdminField id="auth-slug" label="Slug" required>
                <input
                  id="auth-slug"
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, slug: e.target.value }))
                  }
                  className="adm-input w-full px-3 font-mono text-[13px]"
                />
              </AdminField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <AdminField id="auth-qual" label="Qualification / Role" optional>
                <input
                  id="auth-qual"
                  type="text"
                  value={formData.qualification}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, qualification: e.target.value }))
                  }
                  className="adm-input w-full px-3"
                />
              </AdminField>
              <AdminField id="auth-exp" label="Area of Expertise" optional>
                <input
                  id="auth-exp"
                  type="text"
                  value={formData.expertise}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, expertise: e.target.value }))
                  }
                  className="adm-input w-full px-3"
                />
              </AdminField>
            </div>

            <AdminField id="auth-email" label="Public Contact Email" optional>
              <input
                id="auth-email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, email: e.target.value }))
                }
                className="adm-input w-full px-3"
              />
            </AdminField>

            <AdminField id="auth-bio" label="Biography" optional>
              <textarea
                id="auth-bio"
                rows={3}
                value={formData.bio}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, bio: e.target.value }))
                }
                className="adm-input w-full px-3 py-2 resize-y"
              />
            </AdminField>

            <AdminField id="auth-avatar" label="Avatar Photo" optional>
              <ImageUpload
                value={formData.avatarUrl}
                onChange={(url) =>
                  setFormData((p) => ({ ...p, avatarUrl: url }))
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
                {editing ? "Save Changes" : "Create Author"}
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
        title={`Delete author “${deleteTarget?.name || ""}”?`}
        description="This permanently removes the author profile from the CMS."
        confirmLabel="Delete author"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </AdminShell>
  );
}

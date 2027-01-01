"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminLayout";
import {
  AdminAlert,
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
  AdminPageHeader,
  AdminPanel,
} from "@/components/admin/ui/AdminPrimitives";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getEditPostHref, getPublicPostHref } from "@/components/admin/list/ContentListModule";

export interface ContentDetailRecord {
  id: string;
  title: string;
  slug: string;
  postType: string;
  status: string;
  excerpt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  featuredImageUrl: string | null;
  featuredImageAlt: string | null;
  cardImageUrl: string | null;
  readTimeMinutes: number;
  viewCount: number;
  factCheckedBy: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string; slug: string } | null;
  category: { id: string; name: string; slug: string } | null;
  tags: Array<{ id: string; name: string; slug: string }>;
  renderedPreviewHtml: string;
}

function safeAdminReturnPath(returnTo?: string | null): string {
  if (returnTo && returnTo.startsWith("/admin")) {
    return returnTo;
  }
  return "/admin/blogs";
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ContentDetailView({
  record,
  returnTo,
}: {
  record: ContentDetailRecord;
  returnTo?: string | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(record.status);
  const [tab, setTab] = useState<"overview" | "preview">("overview");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const listBackHref = safeAdminReturnPath(returnTo);
  const editHref = getEditPostHref(record, listBackHref);
  const publicHref = getPublicPostHref(record);

  const handleToggleStatus = async () => {
    const nextStatus = status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/admin/posts/${record.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      setStatus(nextStatus);
      toast.success(
        nextStatus === "PUBLISHED" ? "Record published" : "Record moved to draft",
      );
    } catch {
      toast.error("Could not update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/posts/${record.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Record deleted");
      router.push(listBackHref);
      router.refresh();
    } catch {
      toast.error("Failed to delete record");
      setDeleting(false);
    }
  };

  const copyText = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  return (
    <AdminShell>
      <div className="mb-3">
        <Link
          href={listBackHref}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline no-underline"
          style={{ color: "var(--adm-text-secondary)" }}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to list</span>
        </Link>
      </div>

      <AdminPageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Content", href: listBackHref },
          { label: record.title },
        ]}
        title={record.title}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <AdminBadge
              variant={status === "PUBLISHED" ? "success" : "warning"}
              icon={
                status === "PUBLISHED" ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Clock className="h-3 w-3" />
                )
              }
            >
              {status === "PUBLISHED" ? "Published" : "Draft"}
            </AdminBadge>
            <AdminBadge variant="info">{record.postType || "blog"}</AdminBadge>
          </div>
        }
        description={`Slug: /${record.slug} · ID: ${record.id.slice(0, 8)}`}
        secondaryActions={
          <div className="flex items-center gap-2">
            {status === "PUBLISHED" && (
              <a
                href={publicHref}
                target="_blank"
                rel="noopener noreferrer"
                className="adm-btn adm-btn-outline adm-btn-sm no-underline"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Live Page</span>
              </a>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <AdminButton
                  variant="outline"
                  size="icon"
                  aria-label="More record actions"
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </AdminButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52 p-1 z-50"
                style={{
                  backgroundColor: "var(--adm-surface)",
                  borderColor: "var(--adm-border)",
                  borderRadius: "var(--adm-radius-panel)",
                  boxShadow: "var(--adm-overlay-shadow)",
                  color: "var(--adm-text)",
                }}
              >
                <DropdownMenuItem
                  disabled={updatingStatus}
                  onSelect={handleToggleStatus}
                  className="cursor-pointer rounded-[var(--adm-radius-ctrl)] gap-2 py-2 text-[13px] font-medium"
                >
                  {status === "PUBLISHED" ? (
                    <>
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      <span>Move to Draft</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Publish Now</span>
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => copyText(record.id, "Record ID")}
                  className="cursor-pointer rounded-[var(--adm-radius-ctrl)] gap-2 py-2 text-[13px] font-medium"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Record ID</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() =>
                    copyText(`${window.location.origin}${publicHref}`, "Public URL")
                  }
                  className="cursor-pointer rounded-[var(--adm-radius-ctrl)] gap-2 py-2 text-[13px] font-medium"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Public URL</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => setDeleteOpen(true)}
                  className="cursor-pointer rounded-[var(--adm-radius-ctrl)] gap-2 py-2 text-[13px] font-medium"
                  style={{ color: "var(--adm-danger-text)" }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Delete Record</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
        primaryAction={
          <Link href={editHref} className="adm-btn adm-btn-primary no-underline">
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span>Edit</span>
          </Link>
        }
      />

      {/* View Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Record view"
        className="flex items-center gap-1 border-b mb-5 pb-2"
        style={{ borderColor: "var(--adm-border)" }}
      >
        <button
          role="tab"
          type="button"
          aria-selected={tab === "overview"}
          onClick={() => setTab("overview")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--adm-radius-ctrl)] text-[13.5px] font-semibold cursor-pointer border"
          style={{
            backgroundColor:
              tab === "overview" ? "var(--adm-selected)" : "transparent",
            borderColor:
              tab === "overview" ? "var(--adm-accent)" : "transparent",
            color: tab === "overview" ? "var(--adm-text)" : "var(--adm-text-secondary)",
          }}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Overview &amp; Metadata</span>
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={tab === "preview"}
          onClick={() => setTab("preview")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--adm-radius-ctrl)] text-[13.5px] font-semibold cursor-pointer border"
          style={{
            backgroundColor:
              tab === "preview" ? "var(--adm-selected)" : "transparent",
            borderColor:
              tab === "preview" ? "var(--adm-accent)" : "transparent",
            color: tab === "preview" ? "var(--adm-text)" : "var(--adm-text-secondary)",
          }}
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
          <span>Authorized Preview</span>
        </button>
      </div>

      {tab === "overview" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Primary Metadata Column */}
          <div className="lg:col-span-8 space-y-5">
            <AdminPanel title="Summary">
              <p
                className="text-[14.5px] leading-relaxed m-0"
                style={{ color: "var(--adm-text)" }}
              >
                {record.excerpt || "No excerpt has been authored for this record."}
              </p>
            </AdminPanel>

            <AdminPanel title="SEO & Discovery Metadata">
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-y-3 gap-x-4 text-[13.5px] m-0">
                <dt className="font-semibold" style={{ color: "var(--adm-text-secondary)" }}>
                  Meta Title
                </dt>
                <dd className="sm:col-span-2 m-0" style={{ color: "var(--adm-text)" }}>
                  {record.metaTitle || record.title}
                </dd>

                <dt className="font-semibold" style={{ color: "var(--adm-text-secondary)" }}>
                  Meta Description
                </dt>
                <dd className="sm:col-span-2 m-0" style={{ color: "var(--adm-text)" }}>
                  {record.metaDescription || "Not set (falls back to excerpt)"}
                </dd>

                <dt className="font-semibold" style={{ color: "var(--adm-text-secondary)" }}>
                  Public Path
                </dt>
                <dd className="sm:col-span-2 m-0 font-mono text-[13px]" style={{ color: "var(--adm-accent)" }}>
                  {publicHref}
                </dd>
              </dl>
            </AdminPanel>

            {record.featuredImageUrl && (
              <AdminPanel title="Featured Media">
                <div className="flex flex-col sm:flex-row items-start gap-4">
                  <img
                    src={record.featuredImageUrl}
                    alt={record.featuredImageAlt || record.title}
                    className="w-full sm:w-44 h-36 object-contain rounded-lg border p-2"
                    style={{
                      borderColor: "var(--adm-border)",
                      backgroundColor: "var(--adm-subtle)",
                    }}
                  />
                  <div className="space-y-1.5 text-[13px] min-w-0">
                    <p className="m-0 font-semibold" style={{ color: "var(--adm-text)" }}>
                      Alt text
                    </p>
                    <p className="m-0" style={{ color: "var(--adm-text-secondary)" }}>
                      {record.featuredImageAlt || "Missing alt text — consider adding descriptive alt text in Edit."}
                    </p>
                    <p className="m-0 pt-1 font-mono text-[12px] break-all" style={{ color: "var(--adm-text-secondary)" }}>
                      {record.featuredImageUrl}
                    </p>
                  </div>
                </div>
              </AdminPanel>
            )}
          </div>

          {/* Secondary Details Rail */}
          <div className="lg:col-span-4 space-y-5">
            <AdminPanel title="Record Details">
              <dl className="space-y-3 text-[13px] m-0">
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: "var(--adm-text-secondary)" }}>Views</dt>
                  <dd className="m-0 font-semibold adm-num" style={{ color: "var(--adm-text)" }}>
                    {record.viewCount.toLocaleString("en-US")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: "var(--adm-text-secondary)" }}>Read Time</dt>
                  <dd className="m-0 font-medium adm-num" style={{ color: "var(--adm-text)" }}>
                    {record.readTimeMinutes} min
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: "var(--adm-text-secondary)" }}>Category</dt>
                  <dd className="m-0 font-medium" style={{ color: "var(--adm-text)" }}>
                    {record.category ? (
                      <Link
                        href={`/admin/blogs?category=${encodeURIComponent(record.category.slug)}`}
                        className="hover:underline"
                        style={{ color: "var(--adm-accent)" }}
                      >
                        {record.category.name}
                      </Link>
                    ) : (
                      "Uncategorized"
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: "var(--adm-text-secondary)" }}>Author</dt>
                  <dd className="m-0 font-medium" style={{ color: "var(--adm-text)" }}>
                    {record.author?.name || "Editorial Team"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: "var(--adm-text-secondary)" }}>Reviewed By</dt>
                  <dd className="m-0 font-medium text-right" style={{ color: "var(--adm-text)" }}>
                    {record.reviewedBy || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt style={{ color: "var(--adm-text-secondary)" }}>Fact-Checked By</dt>
                  <dd className="m-0 font-medium text-right" style={{ color: "var(--adm-text)" }}>
                    {record.factCheckedBy || "—"}
                  </dd>
                </div>
                <div
                  className="pt-2 border-t space-y-2"
                  style={{ borderColor: "var(--adm-border)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <dt style={{ color: "var(--adm-text-secondary)" }}>Published</dt>
                    <dd className="m-0 adm-num" style={{ color: "var(--adm-text)" }}>
                      {formatDateTime(record.publishedAt)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt style={{ color: "var(--adm-text-secondary)" }}>Updated</dt>
                    <dd className="m-0 adm-num" style={{ color: "var(--adm-text)" }}>
                      {formatDateTime(record.updatedAt)}
                    </dd>
                  </div>
                </div>
              </dl>
            </AdminPanel>

            <AdminPanel title="Assigned Tags">
              {record.tags.length === 0 ? (
                <p className="text-[13px] m-0" style={{ color: "var(--adm-text-secondary)" }}>
                  No tags linked to this record.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {record.tags.map((tag) => (
                    <AdminBadge key={tag.id} variant="neutral">
                      {tag.name}
                    </AdminBadge>
                  ))}
                </div>
              )}
            </AdminPanel>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {status !== "PUBLISHED" && (
            <AdminAlert variant="warning" title="Private Draft Preview">
              This content is currently in draft status and is only accessible to
              signed-in administrators.
            </AdminAlert>
          )}
          <AdminPanel>
            <article className="max-w-[740px] mx-auto space-y-4">
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight m-0"
                style={{ color: "var(--adm-text)" }}
              >
                {record.title}
              </h2>
              {record.excerpt && (
                <p
                  className="text-[15.5px] leading-relaxed m-0 pb-4 border-b"
                  style={{
                    color: "var(--adm-text-secondary)",
                    borderColor: "var(--adm-border)",
                  }}
                >
                  {record.excerpt}
                </p>
              )}
              <div
                className="prose prose-sm sm:prose-base dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: record.renderedPreviewHtml,
                }}
              />
            </article>
          </AdminPanel>
        </div>
      )}

      <AdminConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete “${record.title}”?`}
        description="This permanently removes the record from the CMS database and cannot be undone."
        confirmLabel="Delete record"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </AdminShell>
  );
}

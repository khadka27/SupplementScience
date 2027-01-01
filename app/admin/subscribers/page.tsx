"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  PauseCircle,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminLayout";
import {
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
  AdminPageHeader,
} from "@/components/admin/ui/AdminPrimitives";
import {
  AdminDataList,
  type AdminColumn,
  type BulkActionItem,
  type RowActionItem,
} from "@/components/admin/list/AdminDataList";

interface SubscriberRecord {
  id: string;
  email: string;
  isActive: boolean;
  subscribedAt: string;
  updatedAt: string;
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

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState("subscribedAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [confirmDelete, setConfirmDelete] = useState<{
    items: SubscriberRecord[];
    submitting: boolean;
  } | null>(null);

  const fetchSubscribers = useCallback(async (background = false) => {
    try {
      if (background) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await fetch("/api/admin/subscribers");
      if (!res.ok) throw new Error(`Failed to fetch subscribers (${res.status})`);
      setSubscribers((await res.json()) || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load subscribers.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchSubscribers(false);
  }, [fetchSubscribers]);

  const handleSetStatus = async (
    items: SubscriberRecord[],
    nextActive: boolean,
  ) => {
    let ok = 0;
    for (const sub of items) {
      const res = await fetch("/api/admin/subscribers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: sub.id, isActive: nextActive }),
      });
      if (res.ok) ok++;
    }
    if (ok > 0) {
      const ids = new Set(items.map((i) => i.id));
      setSubscribers((prev) =>
        prev.map((s) => (ids.has(s.id) ? { ...s, isActive: nextActive } : s)),
      );
      toast.success(
        ok === 1
          ? `Subscriber marked ${nextActive ? "Active" : "Paused"}`
          : `${ok} subscribers updated`,
      );
    } else {
      toast.error("Failed to update subscriber status");
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setConfirmDelete((p) => (p ? { ...p, submitting: true } : null));
    try {
      let deleted = 0;
      for (const sub of confirmDelete.items) {
        const res = await fetch(`/api/admin/subscribers?id=${sub.id}`, {
          method: "DELETE",
        });
        if (res.ok) deleted++;
      }
      if (deleted > 0) {
        const ids = new Set(confirmDelete.items.map((i) => i.id));
        setSubscribers((prev) => prev.filter((s) => !ids.has(s.id)));
        toast.success(
          deleted === 1
            ? "Subscriber removed"
            : `${deleted} subscribers removed`,
        );
      } else {
        toast.error("Failed to remove subscriber");
      }
      setConfirmDelete(null);
    } catch {
      toast.error("Network error removing subscriber");
      setConfirmDelete((p) => (p ? { ...p, submitting: false } : null));
    }
  };

  const filtered = useMemo(() => {
    let list = subscribers;
    if (statusFilter === "active") list = list.filter((s) => s.isActive);
    else if (statusFilter === "inactive") list = list.filter((s) => !s.isActive);
    const q = searchQuery.trim().toLowerCase();
    if (q) list = list.filter((s) => s.email.toLowerCase().includes(q));
    return list;
  }, [subscribers, statusFilter, searchQuery]);

  const exportCsv = () => {
    if (filtered.length === 0) {
      toast.info("No matching subscribers to export");
      return;
    }
    const headers = ["Email", "Status", "Subscribed Date", "Last Updated"];
    const rows = filtered.map((s) => [
      `"${s.email.replace(/"/g, '""')}"`,
      s.isActive ? "Active" : "Paused",
      new Date(s.subscribedAt).toISOString(),
      new Date(s.updatedAt).toISOString(),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} subscribers`);
  };

  const statusTabs = useMemo(
    () => [
      { value: "all", label: "All", count: subscribers.length },
      {
        value: "active",
        label: "Active",
        count: subscribers.filter((s) => s.isActive).length,
      },
      {
        value: "inactive",
        label: "Paused",
        count: subscribers.filter((s) => !s.isActive).length,
      },
    ],
    [subscribers],
  );

  const columns: AdminColumn<SubscriberRecord>[] = useMemo(
    () => [
      {
        id: "email",
        header: "Email Address",
        required: true,
        sortable: true,
        sortValue: (r) => r.email,
        render: (r) => (
          <span className="font-semibold" style={{ color: "var(--adm-text)" }}>
            {r.email}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        sortable: true,
        sortValue: (r) => (r.isActive ? "Active" : "Paused"),
        render: (r) => (
          <AdminBadge variant={r.isActive ? "success" : "neutral"} dot>
            {r.isActive ? "Active" : "Paused"}
          </AdminBadge>
        ),
      },
      {
        id: "subscribedAt",
        header: "Subscribed",
        align: "right",
        sortable: true,
        sortValue: (r) => new Date(r.subscribedAt).getTime(),
        render: (r) => (
          <span
            className="text-[13px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            {formatDate(r.subscribedAt)}
          </span>
        ),
      },
    ],
    [],
  );

  const rowActions: RowActionItem<SubscriberRecord>[] = useMemo(
    () => [
      {
        id: "activate",
        label: "Mark active",
        icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
        hidden: (r) => r.isActive,
        onSelect: (r) => void handleSetStatus([r], true),
      },
      {
        id: "pause",
        label: "Pause subscription",
        icon: <PauseCircle className="h-4 w-4" aria-hidden="true" />,
        hidden: (r) => !r.isActive,
        onSelect: (r) => void handleSetStatus([r], false),
      },
      {
        id: "delete",
        label: "Remove subscriber",
        icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
        destructive: true,
        separatorBefore: true,
        onSelect: (r) => setConfirmDelete({ items: [r], submitting: false }),
      },
    ],
    [],
  );

  const bulkActions: BulkActionItem<SubscriberRecord>[] = useMemo(
    () => [
      {
        id: "bulk-activate",
        label: "Mark active",
        icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
        onAction: (items) => handleSetStatus(items, true),
      },
      {
        id: "bulk-pause",
        label: "Pause",
        icon: <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />,
        onAction: (items) => handleSetStatus(items, false),
      },
      {
        id: "bulk-delete",
        label: "Remove",
        icon: <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />,
        destructive: true,
        onAction: (items) => setConfirmDelete({ items, submitting: false }),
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
          { label: "Subscribers" },
        ]}
        title="Newsletter Subscribers"
        count={filtered.length}
        description="Review newsletter sign-ups, manage active status, and export filtered CSV rosters."
        primaryAction={
          <AdminButton
            variant="outline"
            onClick={exportCsv}
            disabled={filtered.length === 0}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </AdminButton>
        }
      />

      <AdminDataList<SubscriberRecord>
        moduleKey="audience_subscribers"
        rows={filtered}
        totalUnfilteredCount={subscribers.length}
        getRowId={(r) => r.id}
        getRecordName={(r) => r.email}
        columns={columns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        loading={loading}
        refreshing={refreshing}
        error={error}
        onRetry={() => void fetchSubscribers(false)}
        onRefresh={() => void fetchSubscribers(true)}
        statusTabs={statusTabs}
        activeStatusTab={statusFilter}
        onStatusTabChange={(v) => {
          setStatusFilter(v);
          setPage(1);
        }}
        searchQuery={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search email address…"
        activeFilters={
          statusFilter !== "all"
            ? [
                {
                  id: "status",
                  label: `Status: ${statusFilter === "active" ? "Active" : "Paused"}`,
                  onRemove: () => setStatusFilter("all"),
                },
              ]
            : []
        }
        onClearAllFilters={() => {
          setSearchQuery("");
          setStatusFilter("all");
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
        emptyStateTitle="No newsletter subscribers yet"
        emptyStateDescription="Readers who subscribe through the site newsletter form will appear here."
        renderMobileCard={(row, actions, checkbox) => (
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              {checkbox && <div className="pt-0.5">{checkbox}</div>}
              <div className="min-w-0">
                <p
                  className="font-semibold text-[14.5px] truncate m-0"
                  style={{ color: "var(--adm-text)" }}
                >
                  {row.email}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <AdminBadge variant={row.isActive ? "success" : "neutral"} dot>
                    {row.isActive ? "Active" : "Paused"}
                  </AdminBadge>
                  <span
                    className="text-[12px] adm-num"
                    style={{ color: "var(--adm-text-secondary)" }}
                  >
                    {formatDate(row.subscribedAt)}
                  </span>
                </div>
              </div>
            </div>
            {actions}
          </div>
        )}
      />

      <AdminConfirmDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => {
          if (!open) setConfirmDelete(null);
        }}
        title={
          confirmDelete && confirmDelete.items.length > 1
            ? `Remove ${confirmDelete.items.length} subscribers?`
            : `Remove “${confirmDelete?.items[0]?.email || ""}”?`
        }
        description="This permanently removes the selected subscriber record(s) from the database."
        confirmLabel="Remove"
        loading={Boolean(confirmDelete?.submitting)}
        onConfirm={handleDelete}
      />
    </AdminShell>
  );
}

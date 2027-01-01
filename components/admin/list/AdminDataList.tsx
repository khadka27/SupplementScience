"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Filter,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAdminPreferences } from "@/components/admin/AdminThemeProvider";
import {
  AdminButton,
  AdminEmptyState,
  AdminSelect,
  AdminSkeletonRows,
} from "@/components/admin/ui/AdminPrimitives";
import type { AdminDensity, AdminPageSize } from "@/lib/admin-preferences";

export interface AdminColumn<T> {
  id: string;
  header: string;
  align?: "left" | "right";
  required?: boolean;
  defaultHidden?: boolean;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  widthClass?: string;
  render: (row: T) => React.ReactNode;
}

export interface RowActionItem<T> {
  id: string;
  label: string;
  icon?: React.ReactNode;
  href?: (row: T) => string;
  external?: boolean;
  destructive?: boolean;
  hidden?: (row: T) => boolean;
  disabled?: (row: T) => boolean;
  onSelect?: (row: T) => void;
  separatorBefore?: boolean;
}

export interface BulkActionItem<T> {
  id: string;
  label: string;
  icon?: React.ReactNode;
  destructive?: boolean;
  onAction: (selectedRows: T[]) => void | Promise<void>;
}

export interface ActiveFilterChip {
  id: string;
  label: string;
  onRemove: () => void;
}

export interface StatusTabItem {
  value: string;
  label: string;
  count?: number;
}

/* ── RowActions Overflow Menu ────────────────────────────────────────────── */
export function RowActions<T>({
  row,
  recordName,
  actions,
}: {
  row: T;
  recordName: string;
  actions: RowActionItem<T>[];
}) {
  const visible = actions.filter((a) => !a.hidden?.(row));
  if (visible.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="adm-btn adm-btn-ghost adm-btn-icon h-8 w-8 min-h-[34px] min-w-[34px]"
          aria-label={`Actions for ${recordName}`}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-48 p-1 z-50"
        style={{
          backgroundColor: "var(--adm-surface)",
          borderColor: "var(--adm-border)",
          borderRadius: "var(--adm-radius-panel)",
          boxShadow: "var(--adm-overlay-shadow)",
          color: "var(--adm-text)",
        }}
      >
        {visible.map((action, idx) => {
          const isDisabled = Boolean(action.disabled?.(row));
          const href = action.href?.(row);
          return (
            <React.Fragment key={action.id}>
              {action.separatorBefore && idx > 0 && <DropdownMenuSeparator />}
              {href ? (
                <DropdownMenuItem
                  asChild
                  disabled={isDisabled}
                  className="cursor-pointer rounded-[var(--adm-radius-ctrl)]"
                >
                  <a
                    href={href}
                    target={action.external ? "_blank" : undefined}
                    rel={action.external ? "noopener noreferrer" : undefined}
                    className="flex items-center gap-2 py-2 text-[13px] font-medium no-underline"
                    style={
                      action.destructive
                        ? { color: "var(--adm-danger-text)" }
                        : undefined
                    }
                  >
                    {action.icon}
                    <span>{action.label}</span>
                  </a>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  disabled={isDisabled}
                  onSelect={() => action.onSelect?.(row)}
                  className="cursor-pointer rounded-[var(--adm-radius-ctrl)] flex items-center gap-2 py-2 text-[13px] font-medium"
                  style={
                    action.destructive
                      ? { color: "var(--adm-danger-text)" }
                      : undefined
                  }
                >
                  {action.icon}
                  <span>{action.label}</span>
                </DropdownMenuItem>
              )}
            </React.Fragment>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── BulkActionBar ───────────────────────────────────────────────────────── */
export function BulkActionBar<T>({
  selectedRows,
  pageCount,
  totalMatchingCount,
  allMatchingSelected,
  onSelectAllMatching,
  onClearSelection,
  actions,
}: {
  selectedRows: T[];
  pageCount: number;
  totalMatchingCount: number;
  allMatchingSelected: boolean;
  onSelectAllMatching?: () => void;
  onClearSelection: () => void;
  actions: BulkActionItem<T>[];
}) {
  if (selectedRows.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Selected record actions"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-2.5 border mb-3"
      style={{
        backgroundColor: "var(--adm-selected)",
        borderColor: "var(--adm-accent)",
        borderRadius: "var(--adm-radius-ctrl)",
      }}
    >
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span
          className="font-semibold adm-num"
          style={{ color: "var(--adm-text)" }}
        >
          {selectedRows.length} selected
          {!allMatchingSelected &&
            selectedRows.length === pageCount &&
            totalMatchingCount > pageCount && (
              <span
                className="font-normal ml-1"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                (this page)
              </span>
            )}
          {allMatchingSelected && (
            <span
              className="font-normal ml-1"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              (all matching)
            </span>
          )}
        </span>

        {!allMatchingSelected &&
          selectedRows.length === pageCount &&
          totalMatchingCount > pageCount &&
          onSelectAllMatching && (
            <button
              type="button"
              onClick={onSelectAllMatching}
              className="text-[13px] font-semibold underline cursor-pointer bg-transparent border-0 p-0"
              style={{ color: "var(--adm-accent)" }}
            >
              Select all {totalMatchingCount} matching records
            </button>
          )}

        <button
          type="button"
          onClick={onClearSelection}
          className="text-[12.5px] font-medium hover:underline cursor-pointer bg-transparent border-0 p-0 ml-1"
          style={{ color: "var(--adm-text-secondary)" }}
        >
          Clear
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {actions.map((action) => (
          <AdminButton
            key={action.id}
            size="sm"
            variant={action.destructive ? "danger-outline" : "outline"}
            onClick={() => void action.onAction(selectedRows)}
          >
            {action.icon}
            <span>{action.label}</span>
          </AdminButton>
        ))}
      </div>
    </div>
  );
}

/* ── Pagination ──────────────────────────────────────────────────────────── */
export function AdminPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: AdminPageSize;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: AdminPageSize) => void;
}) {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div
      className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1 text-[13px]"
      style={{ color: "var(--adm-text-secondary)" }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="adm-num">
          Showing <strong style={{ color: "var(--adm-text)" }}>{start}–{end}</strong> of{" "}
          <strong style={{ color: "var(--adm-text)" }}>{totalItems}</strong>
        </span>

        {onPageSizeChange && (
          <div className="inline-flex items-center gap-2 shrink-0">
            <label
              htmlFor="adm-page-size"
              className="text-[12.5px] whitespace-nowrap shrink-0"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              Rows:
            </label>
            <AdminSelect
              id="adm-page-size"
              size="sm"
              ariaLabel="Rows per page"
              value={String(pageSize)}
              onValueChange={(v) =>
                onPageSizeChange(Number(v) as AdminPageSize)
              }
              className="w-[76px]"
              options={[
                { value: "10", label: "10" },
                { value: "25", label: "25" },
                { value: "50", label: "50" },
                { value: "100", label: "100" },
              ]}
            />
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="inline-flex items-center gap-1.5"
        >
          <AdminButton
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </AdminButton>
          <span className="px-2.5 adm-num font-medium" style={{ color: "var(--adm-text)" }}>
            Page {page} of {totalPages}
          </span>
          <AdminButton
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </AdminButton>
        </nav>
      )}
    </div>
  );
}

/* ── Main Reusable AdminDataList (Toolbar + DataTable + MobileRecordList) ── */
export interface AdminDataListProps<T> {
  moduleKey: string;
  rows: T[];
  totalUnfilteredCount: number;
  getRowId: (row: T) => string;
  getRecordName: (row: T) => string;
  columns: AdminColumn<T>[];
  renderMobileCard: (row: T, actionsNode: React.ReactNode, checkboxNode?: React.ReactNode) => React.ReactNode;
  rowActions?: RowActionItem<T>[];
  bulkActions?: BulkActionItem<T>[];
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onRefresh?: () => void;
  statusTabs?: StatusTabItem[];
  activeStatusTab?: string;
  onStatusTabChange?: (value: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filterControls?: React.ReactNode;
  activeFilters?: ActiveFilterChip[];
  onClearAllFilters?: () => void;
  sortKey?: string;
  sortDir?: "asc" | "desc";
  onSortChange?: (key: string, dir: "asc" | "desc") => void;
  page: number;
  onPageChange: (page: number) => void;
  emptyStateTitle: string;
  emptyStateDescription: string;
  emptyStateAction?: React.ReactNode;
}

export function AdminDataList<T>({
  moduleKey,
  rows,
  totalUnfilteredCount,
  getRowId,
  getRecordName,
  columns,
  renderMobileCard,
  rowActions = [],
  bulkActions = [],
  loading = false,
  refreshing = false,
  error = null,
  onRetry,
  onRefresh,
  statusTabs,
  activeStatusTab,
  onStatusTabChange,
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search records…",
  filterControls,
  activeFilters = [],
  onClearAllFilters,
  sortKey,
  sortDir = "desc",
  onSortChange,
  page,
  onPageChange,
  emptyStateTitle,
  emptyStateDescription,
  emptyStateAction,
}: AdminDataListProps<T>) {
  const { preferences, patchPreferences, updateModuleTablePref } =
    useAdminPreferences();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [allMatchingSelected, setAllMatchingSelected] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const modulePref = preferences.tableModules[moduleKey];

  // Resolve ordered & visible columns from saved per-module preference
  const orderedColumns = useMemo(() => {
    const savedOrder = modulePref?.columnOrder;
    if (!savedOrder || savedOrder.length === 0) return columns;
    const byId = new Map(columns.map((c) => [c.id, c]));
    const ordered: AdminColumn<T>[] = [];
    for (const id of savedOrder) {
      const col = byId.get(id);
      if (col) {
        ordered.push(col);
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) ordered.push(remaining);
    return ordered;
  }, [columns, modulePref?.columnOrder]);

  const hiddenSet = useMemo(() => {
    if (modulePref?.hiddenColumns) {
      return new Set(modulePref.hiddenColumns);
    }
    return new Set(
      columns.filter((c) => c.defaultHidden && !c.required).map((c) => c.id),
    );
  }, [columns, modulePref?.hiddenColumns]);

  const visibleColumns = useMemo(
    () => orderedColumns.filter((c) => c.required || !hiddenSet.has(c.id)),
    [orderedColumns, hiddenSet],
  );

  // Client-side sorting on matched dataset
  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.id === sortKey);
    if (!col?.sortValue) return rows;
    const list = [...rows];
    list.sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      let cmp = 0;
      if (typeof va === "number" && typeof vb === "number") {
        cmp = va - vb;
      } else {
        cmp = String(va).localeCompare(String(vb), "en", {
          sensitivity: "base",
        });
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [rows, sortKey, sortDir, columns]);

  const pageSize = preferences.tablePageSize;
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, safePage, pageSize]);

  // Selection helpers
  const enableSelection = bulkActions.length > 0;
  const pageIds = useMemo(() => pageRows.map(getRowId), [pageRows, getRowId]);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
  const somePageSelected =
    pageIds.some((id) => selectedIds.has(id)) && !allPageSelected;

  const selectedRows = useMemo(() => {
    if (allMatchingSelected) return sortedRows;
    return sortedRows.filter((r) => selectedIds.has(getRowId(r)));
  }, [sortedRows, selectedIds, allMatchingSelected, getRowId]);

  const toggleRowSelection = (id: string) => {
    setAllMatchingSelected(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePageSelection = () => {
    setAllMatchingSelected(false);
    if (allPageSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of pageIds) next.delete(id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of pageIds) next.add(id);
        return next;
      });
    }
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setAllMatchingSelected(false);
  };

  const toggleColumnVisibility = (colId: string) => {
    const nextHidden = new Set(hiddenSet);
    if (nextHidden.has(colId)) nextHidden.delete(colId);
    else nextHidden.add(colId);
    updateModuleTablePref(moduleKey, {
      hiddenColumns: Array.from(nextHidden),
      columnOrder: orderedColumns.map((c) => c.id),
    });
  };

  const moveColumn = (colId: string, delta: -1 | 1) => {
    const ids = orderedColumns.map((c) => c.id);
    const idx = ids.indexOf(colId);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    updateModuleTablePref(moduleKey, {
      columnOrder: ids,
      hiddenColumns: Array.from(hiddenSet),
    });
  };

  const resetColumns = () => {
    updateModuleTablePref(moduleKey, {
      hiddenColumns: undefined,
      columnOrder: undefined,
    });
  };

  const handleSortClick = (colId: string) => {
    if (!onSortChange) return;
    if (sortKey === colId) {
      onSortChange(colId, sortDir === "asc" ? "desc" : "asc");
    } else {
      onSortChange(colId, "asc");
    }
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 || activeFilters.length > 0;

  return (
    <div className="space-y-3">
      {/* Status Tabs (when meaningful states exist) */}
      {statusTabs && statusTabs.length > 0 && onStatusTabChange && (
        <div
          role="tablist"
          aria-label="Filter by status"
          className="flex flex-wrap items-center gap-1 border-b pb-2"
          style={{ borderColor: "var(--adm-border)" }}
        >
          {statusTabs.map((tab) => {
            const active = activeStatusTab === tab.value;
            return (
              <button
                key={tab.value}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  clearSelection();
                  onStatusTabChange(tab.value);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-[var(--adm-radius-ctrl)] text-[13.5px] font-medium cursor-pointer border transition-colors"
                style={{
                  backgroundColor: active
                    ? "var(--adm-selected)"
                    : "transparent",
                  color: active ? "var(--adm-text)" : "var(--adm-text-secondary)",
                  borderColor: active ? "var(--adm-accent)" : "transparent",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className="adm-num text-[12px] px-1.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: active
                        ? "var(--adm-surface)"
                        : "var(--adm-subtle)",
                      color: "var(--adm-text-secondary)",
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Unified DataToolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <div className="relative flex-1 max-w-[380px] min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
              style={{ color: "var(--adm-text-secondary)" }}
              aria-hidden="true"
            />
            <label htmlFor={`${moduleKey}-search`} className="sr-only">
              {searchPlaceholder}
            </label>
            <input
              id={`${moduleKey}-search`}
              type="search"
              value={searchQuery}
              onChange={(e) => {
                clearSelection();
                onSearchChange(e.target.value);
              }}
              placeholder={searchPlaceholder}
              className="adm-input w-full pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 inline-flex items-center justify-center rounded-md hover:bg-[var(--adm-hover)] cursor-pointer border-0 bg-transparent"
                style={{ color: "var(--adm-text-secondary)" }}
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Desktop Inline Filters */}
          {filterControls && (
            <div className="hidden md:flex items-center gap-2 shrink-0">
              {filterControls}
            </div>
          )}

          {/* Mobile Filter Sheet Trigger */}
          {filterControls && (
            <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="md:hidden adm-btn adm-btn-outline adm-btn-sm shrink-0"
                  aria-label="Open filters"
                >
                  <Filter className="h-4 w-4" aria-hidden="true" />
                  <span>Filters</span>
                </button>
              </SheetTrigger>
              <SheetContent
                side="bottom"
                className="rounded-t-2xl p-5 space-y-4"
                style={{
                  backgroundColor: "var(--adm-surface)",
                  color: "var(--adm-text)",
                  borderColor: "var(--adm-border)",
                }}
              >
                <SheetHeader>
                  <SheetTitle style={{ color: "var(--adm-text)" }}>
                    Filter Records
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-3">{filterControls}</div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  {onClearAllFilters && hasActiveFilters && (
                    <AdminButton
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        onClearAllFilters();
                        setMobileFilterOpen(false);
                      }}
                    >
                      Clear all
                    </AdminButton>
                  )}
                  <AdminButton
                    size="sm"
                    onClick={() => setMobileFilterOpen(false)}
                  >
                    Done
                  </AdminButton>
                </div>
              </SheetContent>
            </Sheet>
          )}
        </div>

        {/* Right Toolbar Controls: Density, Columns, Refresh */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Density Toggle Popover */}
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="adm-btn adm-btn-outline adm-btn-sm"
                aria-label="Table density"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline capitalize">
                  {preferences.density}
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-44 p-2 space-y-1 z-50"
              style={{
                backgroundColor: "var(--adm-surface)",
                borderColor: "var(--adm-border)",
                borderRadius: "var(--adm-radius-panel)",
                boxShadow: "var(--adm-overlay-shadow)",
              }}
            >
              <p
                className="text-[11px] font-semibold uppercase tracking-wider px-2 py-1 m-0"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                Row Density
              </p>
              {(["compact", "comfortable", "spacious"] as AdminDensity[]).map(
                (d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => patchPreferences({ density: d })}
                    className="w-full text-left px-2.5 py-1.5 rounded-[var(--adm-radius-ctrl)] text-[13px] font-medium capitalize cursor-pointer border-0 flex items-center justify-between"
                    style={{
                      backgroundColor:
                        preferences.density === d
                          ? "var(--adm-selected)"
                          : "transparent",
                      color:
                        preferences.density === d
                          ? "var(--adm-accent)"
                          : "var(--adm-text)",
                    }}
                  >
                    <span>{d}</span>
                  </button>
                ),
              )}
            </PopoverContent>
          </Popover>

          {/* Columns Visibility & Keyboard Reordering */}
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="hidden md:inline-flex adm-btn adm-btn-outline adm-btn-sm"
                aria-label="Customize table columns"
              >
                <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Columns</span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-64 p-2.5 space-y-2 z-50"
              style={{
                backgroundColor: "var(--adm-surface)",
                borderColor: "var(--adm-border)",
                borderRadius: "var(--adm-radius-panel)",
                boxShadow: "var(--adm-overlay-shadow)",
              }}
            >
              <div className="flex items-center justify-between px-1">
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  Visible Columns &amp; Order
                </span>
                <button
                  type="button"
                  onClick={resetColumns}
                  className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline cursor-pointer bg-transparent border-0 p-0"
                  style={{ color: "var(--adm-accent)" }}
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              </div>
              <ul className="space-y-1 m-0 p-0 list-none">
                {orderedColumns.map((col, idx) => {
                  const isVisible = col.required || !hiddenSet.has(col.id);
                  return (
                    <li
                      key={col.id}
                      className="flex items-center justify-between gap-2 px-1.5 py-1 rounded-[var(--adm-radius-ctrl)] hover:bg-[var(--adm-hover)]"
                    >
                      <label className="flex items-center gap-2 text-[13px] cursor-pointer min-w-0 flex-1">
                        <Checkbox
                          checked={isVisible}
                          disabled={col.required}
                          onCheckedChange={() => toggleColumnVisibility(col.id)}
                          aria-label={`Toggle ${col.header} column`}
                        />
                        <span
                          className="truncate"
                          style={{ color: "var(--adm-text)" }}
                        >
                          {col.header}
                        </span>
                      </label>
                      <div className="inline-flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveColumn(col.id, -1)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-[var(--adm-pressed)] disabled:opacity-30 cursor-pointer border-0 bg-transparent"
                          style={{ color: "var(--adm-text-secondary)" }}
                          aria-label={`Move ${col.header} column up`}
                        >
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === orderedColumns.length - 1}
                          onClick={() => moveColumn(col.id, 1)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-[var(--adm-pressed)] disabled:opacity-30 cursor-pointer border-0 bg-transparent"
                          style={{ color: "var(--adm-text-secondary)" }}
                          aria-label={`Move ${col.header} column down`}
                        >
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </PopoverContent>
          </Popover>

          {onRefresh && (
            <AdminButton
              variant="outline"
              size="icon"
              onClick={onRefresh}
              loading={refreshing}
              aria-label="Refresh list"
              title="Refresh list"
            >
              {!refreshing && (
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              )}
            </AdminButton>
          )}
        </div>
      </div>

      {/* Active Removable Filter Chips */}
      {hasActiveFilters && (
        <div
          className="flex flex-wrap items-center gap-1.5"
          aria-label="Active filters"
        >
          {searchQuery.trim() && (
            <span className="adm-badge adm-badge-info">
              Search: &ldquo;{searchQuery.trim()}&rdquo;
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="ml-0.5 inline-flex items-center cursor-pointer bg-transparent border-0 p-0 text-current"
                aria-label="Remove search filter"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          )}
          {activeFilters.map((chip) => (
            <span key={chip.id} className="adm-badge adm-badge-neutral">
              {chip.label}
              <button
                type="button"
                onClick={chip.onRemove}
                className="ml-0.5 inline-flex items-center cursor-pointer bg-transparent border-0 p-0 text-current"
                aria-label={`Remove ${chip.label}`}
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          {onClearAllFilters && (
            <button
              type="button"
              onClick={() => {
                clearSelection();
                onClearAllFilters();
              }}
              className="text-[12.5px] font-semibold px-2 py-1 hover:underline cursor-pointer bg-transparent border-0"
              style={{ color: "var(--adm-accent)" }}
            >
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Contextual Bulk Action Bar */}
      {enableSelection && (
        <BulkActionBar<T>
          selectedRows={selectedRows}
          pageCount={pageRows.length}
          totalMatchingCount={sortedRows.length}
          allMatchingSelected={allMatchingSelected}
          onSelectAllMatching={() => setAllMatchingSelected(true)}
          onClearSelection={clearSelection}
          actions={bulkActions.map((a) => ({
            ...a,
            onAction: async (items: T[]) => {
              await a.onAction(items);
              clearSelection();
            },
          }))}
        />
      )}

      {/* Background Refresh Notice while retaining rows */}
      {refreshing && !loading && (
        <div
          role="status"
          aria-live="polite"
          className="text-[12.5px] font-medium"
          style={{ color: "var(--adm-text-secondary)" }}
        >
          Refreshing records…
        </div>
      )}

      {/* Main Content States */}
      {loading ? (
        <AdminSkeletonRows rows={6} />
      ) : error ? (
        <AdminEmptyState
          kind="error"
          title="Unable to load records"
          description={error}
          action={
            onRetry && (
              <AdminButton onClick={onRetry}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </AdminButton>
            )
          }
        />
      ) : totalUnfilteredCount === 0 ? (
        <AdminEmptyState
          kind="empty"
          title={emptyStateTitle}
          description={emptyStateDescription}
          action={emptyStateAction}
        />
      ) : sortedRows.length === 0 ? (
        <AdminEmptyState
          kind="filtered"
          title="No matching records"
          description="No items matched your current search or filter settings."
          action={
            onClearAllFilters && (
              <AdminButton variant="outline" onClick={onClearAllFilters}>
                Clear all filters
              </AdminButton>
            )
          }
        />
      ) : (
        <>
          {/* Desktop / Tablet DataTable (>= 768px) */}
          <div className="hidden md:block adm-table-wrap">
            <table
              className={cn(
                "adm-table",
                preferences.tableStriped && "adm-table-striped",
                preferences.tableStickyHeader && "adm-table-sticky",
              )}
            >
              <thead>
                <tr>
                  {enableSelection && (
                    <th className="w-10">
                      <Checkbox
                        checked={
                          allPageSelected
                            ? true
                            : somePageSelected
                              ? "indeterminate"
                              : false
                        }
                        onCheckedChange={togglePageSelection}
                        aria-label="Select all records on this page"
                      />
                    </th>
                  )}
                  {visibleColumns.map((col) => {
                    const isSorted = sortKey === col.id;
                    return (
                      <th
                        key={col.id}
                        className={cn(
                          col.align === "right" && "adm-num-col",
                          col.widthClass,
                        )}
                        aria-sort={
                          isSorted
                            ? sortDir === "asc"
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                      >
                        {col.sortable && onSortChange ? (
                          <button
                            type="button"
                            onClick={() => handleSortClick(col.id)}
                            className={cn(
                              "inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-inherit cursor-pointer bg-transparent border-0 p-0",
                              col.align === "right" && "flex-row-reverse",
                            )}
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sortDir === "asc" ? (
                                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown
                                className="h-3 w-3 opacity-45"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    );
                  })}
                  {rowActions.length > 0 && (
                    <th className="w-12 adm-num-col">
                      <span className="sr-only">Actions</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => {
                  const id = getRowId(row);
                  const isSelected = allMatchingSelected || selectedIds.has(id);
                  return (
                    <tr key={id} data-selected={isSelected ? "true" : undefined}>
                      {enableSelection && (
                        <td>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleRowSelection(id)}
                            aria-label={`Select ${getRecordName(row)}`}
                          />
                        </td>
                      )}
                      {visibleColumns.map((col) => (
                        <td
                          key={col.id}
                          className={cn(
                            col.align === "right" && "adm-num-col",
                            col.widthClass,
                          )}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                      {rowActions.length > 0 && (
                        <td className="adm-num-col">
                          <RowActions
                            row={row}
                            recordName={getRecordName(row)}
                            actions={rowActions}
                          />
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Record Cards (< 768px) */}
          <ul
            className="md:hidden space-y-2.5 m-0 p-0 list-none"
            role="list"
          >
            {pageRows.map((row) => {
              const id = getRowId(row);
              const isSelected = allMatchingSelected || selectedIds.has(id);
              const actionsNode =
                rowActions.length > 0 ? (
                  <RowActions
                    row={row}
                    recordName={getRecordName(row)}
                    actions={rowActions}
                  />
                ) : null;
              const checkboxNode = enableSelection ? (
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleRowSelection(id)}
                  aria-label={`Select ${getRecordName(row)}`}
                />
              ) : undefined;
              return (
                <li
                  key={id}
                  className="adm-panel p-3.5"
                  style={
                    isSelected
                      ? {
                          borderColor: "var(--adm-accent)",
                          backgroundColor: "var(--adm-selected)",
                        }
                      : undefined
                  }
                >
                  {renderMobileCard(row, actionsNode, checkboxNode)}
                </li>
              );
            })}
          </ul>

          {/* Pagination */}
          <AdminPagination
            page={safePage}
            totalPages={totalPages}
            totalItems={sortedRows.length}
            pageSize={pageSize}
            onPageChange={onPageChange}
            onPageSizeChange={(nextSize) => {
              patchPreferences({ tablePageSize: nextSize });
              onPageChange(1);
            }}
          />
        </>
      )}
    </div>
  );
}

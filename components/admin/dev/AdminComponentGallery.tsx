"use client";

import React, { useState } from "react";
import {
  FileText,
  FolderOpen,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminLayout";
import { useAdminPreferences } from "@/components/admin/AdminThemeProvider";
import type { AdminDensity, AdminThemeMode } from "@/lib/admin-preferences";
import {
  AdminAlert,
  AdminBadge,
  AdminButton,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminField,
  AdminKpiCard,
  AdminPageHeader,
  AdminPanel,
  AdminSelect,
  AdminSkeletonRows,
  AdminSwitch,
} from "@/components/admin/ui/AdminPrimitives";
import { AdminPagination } from "@/components/admin/list/AdminDataList";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function AdminComponentGallery() {
  const { preferences, setPreviewPreferences } = useAdminPreferences();
  const [longLabels, setLongLabels] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [page, setPage] = useState(2);
  const [demoStatus, setDemoStatus] = useState("draft");
  const [demoCategory, setDemoCategory] = useState("all");

  const previewTheme = (theme: AdminThemeMode) => {
    setPreviewPreferences({ ...preferences, theme });
  };

  const previewDensity = (density: AdminDensity) => {
    setPreviewPreferences({ ...preferences, density });
  };

  return (
    <AdminShell>
      <AdminPageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Dev", href: "/admin/dev/components" },
          { label: "Component Gallery" },
        ]}
        title="Admin Component Gallery"
        count="Dev only"
        description="Development-only reference showcasing shared design tokens, component families, density modes, and edge-case labels."
        primaryAction={
          <AdminButton
            variant="outline"
            size="sm"
            onClick={() => setPreviewPreferences(null)}
          >
            Reset preview
          </AdminButton>
        }
      />

      {/* Preview Controls */}
      <AdminPanel
        title="Interactive Stress-Test Controls"
        description="Toggle light/dark, density, and long-label edge cases without modifying saved user settings."
        className="mb-6"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            {(["light", "dark", "system"] as AdminThemeMode[]).map((t) => (
              <AdminButton
                key={t}
                size="sm"
                variant={preferences.theme === t ? "primary" : "outline"}
                onClick={() => previewTheme(t)}
              >
                {t}
              </AdminButton>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {(["compact", "comfortable", "spacious"] as AdminDensity[]).map(
              (d) => (
                <AdminButton
                  key={d}
                  size="sm"
                  variant={preferences.density === d ? "primary" : "outline"}
                  onClick={() => previewDensity(d)}
                >
                  {d}
                </AdminButton>
              ),
            )}
          </div>
          <div className="inline-flex items-center gap-2.5 text-[13px] font-medium ml-auto">
            <AdminSwitch
              id="gal-long-labels"
              checked={longLabels}
              onCheckedChange={setLongLabels}
            />
            <label htmlFor="gal-long-labels" className="cursor-pointer">
              Long-label stress test
            </label>
          </div>
        </div>
      </AdminPanel>

      <div className="space-y-6">
        {/* Actions */}
        <AdminPanel title="Actions" description="Button hierarchy, sizes, loading, and disabled states.">
          <div className="flex flex-wrap items-center gap-2.5">
            <AdminButton variant="primary">
              <Plus className="h-4 w-4" />
              {longLabels
                ? "Create New Evidence-Based Supplement Monograph"
                : "Primary action"}
            </AdminButton>
            <AdminButton variant="secondary">Secondary</AdminButton>
            <AdminButton variant="outline">Outline</AdminButton>
            <AdminButton variant="ghost">Ghost</AdminButton>
            <AdminButton variant="danger">
              <Trash2 className="h-4 w-4" />
              Delete
            </AdminButton>
            <AdminButton variant="danger-outline">Danger outline</AdminButton>
            <AdminButton variant="primary" loading>
              Saving
            </AdminButton>
            <AdminButton variant="outline" disabled>
              Disabled
            </AdminButton>
            <AdminButton variant="outline" size="icon" aria-label="More options">
              <MoreHorizontal className="h-4 w-4" />
            </AdminButton>
          </div>
        </AdminPanel>

        {/* Data & KPIs */}
        <AdminPanel title="Data & Status" description="KPI cards, semantic badges, and structured tables.">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
            <AdminKpiCard
              label={
                longLabels
                  ? "Total Verified Evidence-Based Ingredient Monographs Published"
                  : "Published Articles"
              }
              value={142}
              delta="+14% vs prior"
              deltaVariant="success"
              subtext="12 drafts awaiting review"
              icon={<FileText className="h-4 w-4" />}
            />
            <AdminKpiCard
              label="Pending Reviews"
              value={0}
              delta="0 prior baseline"
              deltaVariant="neutral"
              subtext="Zero baseline handled explicitly"
              icon={<FolderOpen className="h-4 w-4" />}
            />
            <AdminKpiCard
              label="Active Subscribers"
              value={1284}
              delta="+28 this month"
              deltaVariant="info"
              subtext="Confirmed double opt-in"
              icon={<Users className="h-4 w-4" />}
            />
          </div>

          <div className="flex flex-wrap gap-2 mb-5">
            <AdminBadge variant="success" dot>
              Published
            </AdminBadge>
            <AdminBadge variant="warning" dot>
              Draft
            </AdminBadge>
            <AdminBadge variant="info">Scheduled</AdminBadge>
            <AdminBadge variant="danger">FDA Recall Alert</AdminBadge>
            <AdminBadge variant="neutral">Archived</AdminBadge>
          </div>

          <div className="overflow-x-auto border rounded-[var(--adm-radius-ctrl)]" style={{ borderColor: "var(--adm-border)" }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th className="text-right">Views</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-semibold">
                    {longLabels
                      ? "Ashwagandha (Withania somnifera): Double-Blind Clinical Monograph on Cortisol Modulation, Thyroid Interactions, and Liver Safety Signals"
                      : "Ashwagandha (Withania somnifera)"}
                  </td>
                  <td>
                    <AdminBadge variant="success" dot>
                      Published
                    </AdminBadge>
                  </td>
                  <td className="text-right adm-num">2,418</td>
                </tr>
                <tr>
                  <td className="font-semibold">Magnesium Glycinate Monograph</td>
                  <td>
                    <AdminBadge variant="warning" dot>
                      Draft
                    </AdminBadge>
                  </td>
                  <td className="text-right adm-num">0</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <AdminPagination
              page={page}
              totalPages={6}
              totalItems={142}
              pageSize={25}
              onPageChange={setPage}
            />
          </div>
        </AdminPanel>

        {/* Fields */}
        <AdminPanel title="Fields" description="Persistent labels, helpers, validation errors, and read-only states.">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AdminField id="gal-text" label="Article Title" required helper="Shown as the primary H1.">
              <input id="gal-text" className="adm-input" defaultValue="Berberine Clinical Safety" />
            </AdminField>
            <AdminField id="gal-err" label="URL Slug" required error="Slug must be lowercase letters, numbers, and hyphens.">
              <input id="gal-err" className="adm-input" aria-invalid="true" defaultValue="Bad Slug!" />
            </AdminField>
            <AdminField id="gal-search" label="Search Filter" optional>
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--adm-text-secondary)" }} />
                <input id="gal-search" className="adm-input pl-9" placeholder="Filter records…" />
              </div>
            </AdminField>
            <AdminField id="gal-select" label="Status">
              <AdminSelect
                id="gal-select"
                ariaLabel="Demo status"
                value={demoStatus}
                onValueChange={setDemoStatus}
                className="w-full"
                options={[
                  { value: "draft", label: "Draft" },
                  { value: "published", label: "Published" },
                ]}
              />
            </AdminField>
          </div>
        </AdminPanel>

        {/* Feedback */}
        <AdminPanel title="Feedback & States" description="Alerts, skeletons, toasts, and empty/error panels.">
          <div className="space-y-3 mb-5">
            <AdminAlert variant="info" title="Information">
              Changes apply immediately in preview mode until saved.
            </AdminAlert>
            <AdminAlert variant="success" title="Saved">
              Draft saved cleanly without publishing.
            </AdminAlert>
            <AdminAlert variant="warning" title="Unsaved edits">
              Confirm discard before leaving this page.
            </AdminAlert>
            <AdminAlert
              variant="danger"
              title="Request failed"
              action={
                <AdminButton
                  size="sm"
                  variant="outline"
                  onClick={() => toast.success("Retry triggered")}
                >
                  Retry
                </AdminButton>
              }
            >
              Could not reach the server. Your typed input has been preserved.
            </AdminAlert>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            <AdminEmptyState
              kind="filtered"
              title="No matching records"
              description="Adjust or clear your active filters to see results."
              action={<AdminButton size="sm" variant="outline">Clear filters</AdminButton>}
            />
            <AdminEmptyState
              kind="denied"
              title="Restricted area"
              description="Your current role cannot modify workspace tokens."
            />
          </div>

          <AdminSkeletonRows rows={2} />
        </AdminPanel>

        {/* Overlays */}
        <AdminPanel title="Overlays" description="Tooltip, dropdown menu, confirmation dialog, and side sheet.">
          <div className="flex flex-wrap items-center gap-3">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <AdminButton variant="outline">Hover or focus tooltip</AdminButton>
                </TooltipTrigger>
                <TooltipContent>Tooltip inherits scoped admin styling</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <AdminButton variant="outline">Open dropdown menu</AdminButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => toast.info("Action 1")}>
                  Edit record
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => toast.info("Action 2")}>
                  Copy permalink
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <AdminButton variant="danger-outline" onClick={() => setConfirmOpen(true)}>
              Open confirm dialog
            </AdminButton>

            <AdminButton variant="secondary" onClick={() => setSheetOpen(true)}>
              Open side sheet
            </AdminButton>

            <AdminButton
              variant="ghost"
              onClick={() => toast.success("Toast notification preview")}
            >
              Trigger toast
            </AdminButton>
          </div>
        </AdminPanel>
      </div>

      <AdminConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete test item?"
        description="This confirmation dialog demonstrates accessible focus trapping and destructive hierarchy."
        confirmLabel="Confirm delete"
        onConfirm={() => {
          setConfirmOpen(false);
          toast.info("Confirmed in gallery (no data affected).");
        }}
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Filter &amp; Detail Sheet</SheetTitle>
            <SheetDescription>
              Side sheet inheriting scoped admin surface tokens.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-3">
            <AdminField id="sheet-demo" label="Category filter">
              <AdminSelect
                id="sheet-demo"
                ariaLabel="Sheet category filter"
                value={demoCategory}
                onValueChange={setDemoCategory}
                className="w-full"
                options={[
                  { value: "all", label: "All topics" },
                  { value: "stress-cortisol", label: "Stress & Cortisol" },
                ]}
              />
            </AdminField>
          </div>
        </SheetContent>
      </Sheet>
    </AdminShell>
  );
}

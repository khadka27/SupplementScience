"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Laptop,
  LayoutDashboard,
  Lock,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sun,
  Table2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  ACCENT_PRESETS,
  DASHBOARD_WIDGET_META,
  DEFAULT_ADMIN_PREFERENCES,
  DEFAULT_DASHBOARD_WIDGETS,
  type AdminAccentPreset,
  type AdminButtonStyle,
  type AdminCardStyle,
  type AdminCornerStyle,
  type AdminDensity,
  type AdminFontFamily,
  type AdminMotionMode,
  type AdminPageSize,
  type AdminPageWidth,
  type AdminPreferences,
  type AdminSidebarMode,
  type AdminTextScale,
  type AdminThemeMode,
  type DashboardWidgetId,
  computeAdminCssVariables,
  validateCustomAccentHex,
} from "@/lib/admin-preferences";
import { useAdminPreferences } from "@/components/admin/AdminThemeProvider";
import {
  AdminAlert,
  AdminBadge,
  AdminButton,
  AdminPanel,
  AdminSelect,
  AdminSwitch,
} from "@/components/admin/ui/AdminPrimitives";

interface DiffItem {
  key: string;
  label: string;
  from: string;
  to: string;
}

const PREF_LABELS: Record<string, string> = {
  theme: "Theme",
  accentPreset: "Accent",
  customAccentHex: "Custom accent hex",
  density: "Density",
  sidebarMode: "Sidebar",
  motion: "Motion",
  fontFamily: "Typography",
  textScale: "Text scale",
  pageWidth: "Page width",
  corners: "Corners",
  cardStyle: "Cards",
  buttonStyle: "Buttons",
  tableStriped: "Alternating table rows",
  tableStickyHeader: "Sticky table headers",
  tablePageSize: "Default page size",
  tableModules: "Saved table columns",
  dashboardWidgets: "Dashboard widgets",
};

function formatPrefValue(key: keyof AdminPreferences, val: unknown): string {
  if (typeof val === "boolean") return val ? "On" : "Off";
  if (key === "tableModules") {
    const count = val && typeof val === "object" ? Object.keys(val).length : 0;
    return count === 0 ? "Default columns" : `${count} customized module${count === 1 ? "" : "s"}`;
  }
  if (key === "dashboardWidgets" && Array.isArray(val)) {
    const visible = val.filter((w: any) => w.visible).map((w: any) => DASHBOARD_WIDGET_META[w.id as DashboardWidgetId]?.label || w.id);
    return `${visible.length}/${val.length} visible (${visible.slice(0, 3).join(", ")}${visible.length > 3 ? "…" : ""})`;
  }
  if (key === "textScale") {
    return val === "sm" ? "Small" : val === "lg" ? "Large" : "Default";
  }
  if (key === "fontFamily") {
    return val === "system" ? "System sans" : "Brand font";
  }
  if (key === "tablePageSize") {
    return `${val} rows`;
  }
  return String(val).charAt(0).toUpperCase() + String(val).slice(1);
}

function computeDiffs(saved: AdminPreferences, draft: AdminPreferences): DiffItem[] {
  const keys: Array<keyof AdminPreferences> = [
    "theme",
    "accentPreset",
    "customAccentHex",
    "density",
    "sidebarMode",
    "motion",
    "fontFamily",
    "textScale",
    "pageWidth",
    "corners",
    "cardStyle",
    "buttonStyle",
    "tableStriped",
    "tableStickyHeader",
    "tablePageSize",
    "tableModules",
    "dashboardWidgets",
  ];
  const diffs: DiffItem[] = [];
  for (const key of keys) {
    if (key === "customAccentHex" && draft.accentPreset !== "custom" && saved.accentPreset !== "custom") {
      continue;
    }
    const a = JSON.stringify(saved[key]);
    const b = JSON.stringify(draft[key]);
    if (a !== b) {
      diffs.push({
        key,
        label: PREF_LABELS[key] || key,
        from: formatPrefValue(key, saved[key]),
        to: formatPrefValue(key, draft[key]),
      });
    }
  }
  return diffs;
}

function OptionGroup<T extends string>({
  legend,
  value,
  options,
  disabled,
  locked,
  onChange,
}: {
  legend: string;
  value: T;
  options: Array<{ value: T; label: string; icon?: React.ReactNode; hint?: string }>;
  disabled?: boolean;
  locked?: boolean;
  onChange: (next: T) => void;
}) {
  return (
    <fieldset className="space-y-2 border-0 p-0 m-0" disabled={disabled || locked}>
      <div className="flex items-center justify-between gap-2">
        <legend
          className="text-[13px] font-semibold"
          style={{ color: "var(--adm-text)" }}
        >
          {legend}
        </legend>
        {locked && (
          <span
            className="inline-flex items-center gap-1 text-[11px] font-medium"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            <Lock className="h-3 w-3" aria-hidden="true" />
            Locked by policy
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled || locked}
              onClick={() => onChange(opt.value)}
              className="inline-flex items-center gap-2 px-3 py-2 text-[13px] font-medium border transition-colors min-h-[40px] disabled:opacity-50"
              style={{
                borderRadius: "var(--adm-radius-ctrl)",
                backgroundColor: active ? "var(--adm-selected)" : "var(--adm-surface)",
                borderColor: active ? "var(--adm-accent)" : "var(--adm-border-strong)",
                color: active ? "var(--adm-text)" : "var(--adm-text-secondary)",
              }}
            >
              {opt.icon}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ── Live Miniature Sample Preview ─────────────────────────────────────────── */
function LiveAppearanceSample({
  draft,
  systemIsDark,
}: {
  draft: AdminPreferences;
  systemIsDark: boolean;
}) {
  const sampleDark =
    draft.theme === "dark"
      ? true
      : draft.theme === "light"
        ? false
        : systemIsDark;

  const sampleVars = useMemo(() => {
    const computed = computeAdminCssVariables(draft, sampleDark);
    const surfaceTokens: Record<string, string> = sampleDark
      ? {
          "--adm-canvas": "#0D1412",
          "--adm-surface": "#141E1B",
          "--adm-subtle": "#1D2B26",
          "--adm-text": "#F1F7F4",
          "--adm-text-secondary": "#B3C4BC",
          "--adm-border": "#30433B",
          "--adm-border-strong": "#3F584D",
          "--adm-hover": "#1A2924",
          "--adm-success-bg": "#112D21",
          "--adm-success-text": "#7CE4B2",
          "--adm-success-border": "#22573F",
          "--adm-warning-bg": "#2D210B",
          "--adm-warning-text": "#F7C86E",
          "--adm-warning-border": "#5A4115",
          "--adm-danger-bg": "#361614",
          "--adm-danger-text": "#FFB4AC",
          "--adm-danger-border": "#682924",
        }
      : {
          "--adm-canvas": "#F5F7F6",
          "--adm-surface": "#FFFFFF",
          "--adm-subtle": "#EFF4F1",
          "--adm-text": "#14251F",
          "--adm-text-secondary": "#51635B",
          "--adm-border": "#DDE6E0",
          "--adm-border-strong": "#C2D1C8",
          "--adm-hover": "#EEF4F0",
          "--adm-success-bg": "#E7F6EE",
          "--adm-success-text": "#0E6245",
          "--adm-success-border": "#B7E2CC",
          "--adm-warning-bg": "#FEF5E4",
          "--adm-warning-text": "#8C5407",
          "--adm-warning-border": "#F2D49B",
          "--adm-danger-bg": "#FDECEC",
          "--adm-danger-text": "#B42318",
          "--adm-danger-border": "#F5C2BF",
        };
    return { ...surfaceTokens, ...computed };
  }, [draft, sampleDark]);

  return (
    <div
      aria-label="Live appearance preview"
      className="border overflow-hidden"
      data-adm-buttons={draft.buttonStyle}
      data-adm-motion={draft.motion}
      style={{
        ...(sampleVars as React.CSSProperties),
        backgroundColor: "var(--adm-canvas)",
        color: "var(--adm-text)",
        borderColor: "var(--adm-border-strong)",
        borderRadius: "var(--adm-radius-panel)",
        fontFamily: "var(--adm-font)",
      }}
    >
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b text-[12px]"
        style={{
          backgroundColor: "var(--adm-surface)",
          borderColor: "var(--adm-border)",
          color: "var(--adm-text-secondary)",
        }}
      >
        <span className="font-semibold" style={{ color: "var(--adm-text)" }}>
          Live interface preview
        </span>
        <span className="adm-num">
          {sampleDark ? "Dark" : "Light"} · {draft.density} · {draft.corners}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[176px_minmax(0,1fr)] gap-3 p-3.5">
        {/* Miniature Sidebar Navigation Item */}
        <div
          className="p-2.5 border space-y-1.5"
          style={{
            backgroundColor: "var(--adm-surface)",
            borderColor: "var(--adm-border)",
            borderRadius: "var(--adm-radius-panel)",
            boxShadow: "var(--adm-card-shadow)",
          }}
        >
          <p
            className="text-[10px] font-semibold uppercase tracking-wider px-2 m-0"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            Navigation
          </p>
          <div
            className="relative flex items-center gap-2 px-2.5 py-2 text-[12.5px] font-semibold"
            style={{
              backgroundColor: "var(--adm-selected)",
              color: "var(--adm-text)",
              borderRadius: "var(--adm-radius-ctrl)",
            }}
          >
            <span
              className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full"
              style={{ backgroundColor: "var(--adm-accent)" }}
              aria-hidden="true"
            />
            <span>All Content</span>
          </div>
          <div
            className="flex items-center gap-2 px-2.5 py-1.5 text-[12.5px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            <span>Ingredients</span>
          </div>
          <div
            className="flex items-center gap-2 px-2.5 py-1.5 text-[12.5px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            <span>Categories</span>
          </div>
        </div>

        {/* Miniature KPI, Input, Buttons, Statuses, Table Row & Focus Ring */}
        <div className="space-y-3 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* KPI card */}
            <div
              className="p-3 border"
              style={{
                backgroundColor: "var(--adm-surface)",
                borderColor: "var(--adm-border)",
                borderRadius: "var(--adm-radius-panel)",
                boxShadow: "var(--adm-card-shadow)",
              }}
            >
              <span
                className="text-[11.5px] font-medium"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                Published Monographs
              </span>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span
                  className="adm-num font-bold leading-none"
                  style={{ fontSize: "calc(22px * var(--adm-scale))" }}
                >
                  142
                </span>
                <span
                  className="adm-badge adm-num"
                  style={{
                    backgroundColor: "var(--adm-success-bg)",
                    color: "var(--adm-success-text)",
                    borderColor: "var(--adm-success-border)",
                  }}
                >
                  +12%
                </span>
              </div>
            </div>

            {/* Focus state + Input + Buttons */}
            <div
              className="p-3 border space-y-2"
              style={{
                backgroundColor: "var(--adm-surface)",
                borderColor: "var(--adm-border)",
                borderRadius: "var(--adm-radius-panel)",
                boxShadow: "var(--adm-card-shadow)",
              }}
            >
              <label
                htmlFor="preview-sample-input"
                className="block text-[11.5px] font-semibold"
                style={{ color: "var(--adm-text)" }}
              >
                Sample input &amp; focus ring
              </label>
              <input
                id="preview-sample-input"
                type="text"
                readOnly
                value="Ashwagandha monograph"
                aria-label="Sample focused input"
                className="w-full px-2.5 text-[12.5px] border"
                style={{
                  height: "34px",
                  borderRadius: "var(--adm-radius-ctrl)",
                  backgroundColor: "var(--adm-surface)",
                  color: "var(--adm-text)",
                  borderColor: "var(--adm-focus)",
                  outline: "2px solid var(--adm-focus)",
                  outlineOffset: "2px",
                }}
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span
                  className="adm-btn adm-btn-primary text-[12px]"
                  style={{ minHeight: "32px", padding: "0 11px" }}
                >
                  Publish
                </span>
                <span
                  className="adm-btn adm-btn-outline text-[12px]"
                  style={{ minHeight: "32px", padding: "0 11px" }}
                >
                  Save draft
                </span>
              </div>
            </div>
          </div>

          {/* Semantic Statuses + Miniature Table Row */}
          <div
            className="border overflow-hidden"
            style={{
              backgroundColor: "var(--adm-surface)",
              borderColor: "var(--adm-border)",
              borderRadius: "var(--adm-radius-panel)",
              boxShadow: "var(--adm-card-shadow)",
            }}
          >
            <div
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider border-b"
              style={{
                backgroundColor: "var(--adm-subtle)",
                borderColor: "var(--adm-border)",
                color: "var(--adm-text-secondary)",
              }}
            >
              <span>Record</span>
              <span>Status</span>
              <span>Views</span>
            </div>
            <div
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-3 border-b"
              style={{
                paddingTop: "var(--adm-row-py)",
                paddingBottom: "var(--adm-row-py)",
                borderColor: "var(--adm-border)",
                fontSize: "calc(13px * var(--adm-scale))",
              }}
            >
              <span className="font-semibold truncate">
                Magnesium Glycinate Evidence Review
              </span>
              <span
                className="adm-badge"
                style={{
                  backgroundColor: "var(--adm-success-bg)",
                  color: "var(--adm-success-text)",
                  borderColor: "var(--adm-success-border)",
                }}
              >
                Published
              </span>
              <span className="adm-num" style={{ color: "var(--adm-text-secondary)" }}>
                1,284
              </span>
            </div>
            <div
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-3"
              style={{
                paddingTop: "var(--adm-row-py)",
                paddingBottom: "var(--adm-row-py)",
                backgroundColor: draft.tableStriped ? "var(--adm-subtle)" : "transparent",
                fontSize: "calc(13px * var(--adm-scale))",
              }}
            >
              <span className="font-medium truncate">
                Safety Alert: Undeclared Ingredients
              </span>
              <div className="flex items-center gap-1.5">
                <span
                  className="adm-badge"
                  style={{
                    backgroundColor: "var(--adm-warning-bg)",
                    color: "var(--adm-warning-text)",
                    borderColor: "var(--adm-warning-border)",
                  }}
                >
                  Draft
                </span>
                <span
                  className="adm-badge hidden sm:inline-flex"
                  style={{
                    backgroundColor: "var(--adm-danger-bg)",
                    color: "var(--adm-danger-text)",
                    borderColor: "var(--adm-danger-border)",
                  }}
                >
                  Alert
                </span>
              </div>
              <span className="adm-num" style={{ color: "var(--adm-text-secondary)" }}>
                —
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Main Customizer Component ────────────────────────────────────────────── */
export function AppearanceCustomizer() {
  const { data: session } = useSession();
  const {
    savedPreferences,
    resolvedDark,
    storageAvailable,
    userScopeId,
    lockedKeys,
    savePreferences,
    setPreviewPreferences,
  } = useAdminPreferences();
  const accountLabel =
    session?.user?.name || session?.user?.email || userScopeId;

  const [draft, setDraft] = useState<AdminPreferences>(savedPreferences);
  const [customHexInput, setCustomHexInput] = useState(
    savedPreferences.customAccentHex,
  );
  const [advancedOpen, setAdvancedOpen] = useState(false);

  // Sync draft when savedPreferences loads or user account switches
  useEffect(() => {
    setDraft(savedPreferences);
    setCustomHexInput(savedPreferences.customAccentHex);
  }, [savedPreferences]);

  // Auto-open Advanced panel if arriving at #dashboard-widgets
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.location.hash === "#dashboard-widgets"
    ) {
      setAdvancedOpen(true);
    }
  }, []);

  // Clear temporary live preview on unmount so unsaved changes never leak
  useEffect(() => {
    return () => {
      setPreviewPreferences(null);
    };
  }, [setPreviewPreferences]);

  const customHexCheck = useMemo(
    () => validateCustomAccentHex(customHexInput),
    [customHexInput],
  );

  const isCustomHexInvalid =
    draft.accentPreset === "custom" && !customHexCheck.valid;

  const diffs = useMemo(
    () => computeDiffs(savedPreferences, draft),
    [savedPreferences, draft],
  );
  const hasChanges = diffs.length > 0;

  // Apply live preview to the admin shell whenever draft changes
  useEffect(() => {
    if (hasChanges && !isCustomHexInvalid) {
      setPreviewPreferences(draft);
    } else if (!hasChanges) {
      setPreviewPreferences(null);
    }
  }, [draft, hasChanges, isCustomHexInvalid, setPreviewPreferences]);

  const isLocked = (key: keyof AdminPreferences) => lockedKeys.includes(key);

  const updateDraft = <K extends keyof AdminPreferences>(
    key: K,
    val: AdminPreferences[K],
  ) => {
    if (isLocked(key)) return;
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleCustomHexChange = (raw: string) => {
    setCustomHexInput(raw);
    const check = validateCustomAccentHex(raw);
    if (check.valid && check.normalized) {
      setDraft((prev) => ({
        ...prev,
        accentPreset: "custom",
        customAccentHex: check.normalized!,
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        accentPreset: "custom",
      }));
    }
  };

  const handleSave = () => {
    if (isCustomHexInvalid) {
      toast.error(
        customHexCheck.error || "Please choose an accessible custom accent color.",
      );
      return;
    }
    const committed: AdminPreferences = {
      ...draft,
      customAccentHex:
        draft.accentPreset === "custom" && customHexCheck.normalized
          ? customHexCheck.normalized
          : draft.customAccentHex,
    };
    const ok = savePreferences(committed);
    if (ok) {
      toast.success("Appearance preferences saved for this device.");
    } else {
      toast.warning(
        "Applied for this session, but browser storage is unavailable.",
      );
    }
  };

  const handleCancel = () => {
    setDraft(savedPreferences);
    setCustomHexInput(savedPreferences.customAccentHex);
    setPreviewPreferences(null);
    toast.info("Reverted unsaved appearance changes.");
  };

  const stageSectionReset = (keys: Array<keyof AdminPreferences>, label: string) => {
    setDraft((prev) => {
      const next: Record<string, unknown> = { ...prev };
      for (const k of keys) {
        if (!isLocked(k)) {
          next[k] = DEFAULT_ADMIN_PREFERENCES[k];
        }
      }
      return next as unknown as AdminPreferences;
    });
    if (keys.includes("customAccentHex")) {
      setCustomHexInput(DEFAULT_ADMIN_PREFERENCES.customAccentHex);
    }
    toast.info(
      `Staged reset for ${label}. Review changes below and click Save changes to commit.`,
    );
  };

  const stageResetAllAppearance = () => {
    const next: AdminPreferences = {
      ...DEFAULT_ADMIN_PREFERENCES,
      // Preserve per-module saved columns unless user resets tables explicitly
      tableModules: draft.tableModules,
    };
    setDraft(next);
    setCustomHexInput(DEFAULT_ADMIN_PREFERENCES.customAccentHex);
    toast.info(
      "Staged appearance reset. Review the change list below and save to apply.",
    );
  };

  const toggleWidget = (id: DashboardWidgetId) => {
    setDraft((prev) => ({
      ...prev,
      dashboardWidgets: prev.dashboardWidgets.map((w) =>
        w.id === id ? { ...w, visible: !w.visible } : w,
      ),
    }));
  };

  const moveWidget = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.dashboardWidgets.length) return;
    setDraft((prev) => {
      const next = [...prev.dashboardWidgets];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, dashboardWidgets: next };
    });
  };

  const customModuleCount = Object.keys(draft.tableModules).length;

  return (
    <div className="space-y-5">
      {/* Scope transparency banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <AdminBadge variant="info" icon={<Laptop className="h-3.5 w-3.5" />}>
            This device
          </AdminBadge>
          <span
            className="text-[13px]"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            Stored locally for account{" "}
            <strong style={{ color: "var(--adm-text)" }}>{accountLabel}</strong>.
            Does not affect public site visitors or other accounts.
          </span>
        </div>
        <AdminButton
          variant="outline"
          size="sm"
          onClick={stageResetAllAppearance}
          title="Stage default appearance values for review"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset appearance
        </AdminButton>
      </div>

      {!storageAvailable && (
        <AdminAlert variant="warning" title="Local storage unavailable">
          Your browser blocked localStorage access. Changes will preview and apply
          for this session, but will not persist after reload.
        </AdminAlert>
      )}

      {/* Live Sample Preview */}
      <LiveAppearanceSample draft={draft} systemIsDark={resolvedDark} />

      {/* Core Appearance Settings */}
      <AdminPanel
        title="Core Appearance"
        description="Everyday display preferences applied immediately in the preview above."
        actions={
          <AdminButton
            variant="ghost"
            size="sm"
            onClick={() =>
              stageSectionReset(
                [
                  "theme",
                  "accentPreset",
                  "customAccentHex",
                  "density",
                  "sidebarMode",
                  "motion",
                ],
                "Core Appearance",
              )
            }
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset section
          </AdminButton>
        }
      >
        <div className="space-y-6">
          {/* Theme */}
          <OptionGroup<AdminThemeMode>
            legend="Theme"
            value={draft.theme}
            locked={isLocked("theme")}
            onChange={(v) => updateDraft("theme", v)}
            options={[
              {
                value: "system",
                label: "System",
                icon: <Monitor className="h-4 w-4" aria-hidden="true" />,
              },
              {
                value: "light",
                label: "Light",
                icon: <Sun className="h-4 w-4" aria-hidden="true" />,
              },
              {
                value: "dark",
                label: "Dark",
                icon: <Moon className="h-4 w-4" aria-hidden="true" />,
              },
            ]}
          />

          {/* Accent */}
          <fieldset
            className="space-y-2.5 border-0 p-0 m-0"
            disabled={isLocked("accentPreset")}
          >
            <div className="flex items-center justify-between gap-2">
              <legend
                className="text-[13px] font-semibold"
                style={{ color: "var(--adm-text)" }}
              >
                Accent color
              </legend>
              <span
                className="text-[12px]"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                Semantic danger and warning colors always stay independent
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                Object.keys(ACCENT_PRESETS) as Array<
                  Exclude<AdminAccentPreset, "custom">
                >
              ).map((presetKey) => {
                const preset = ACCENT_PRESETS[presetKey];
                const active = draft.accentPreset === presetKey;
                return (
                  <button
                    key={presetKey}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => updateDraft("accentPreset", presetKey)}
                    className="inline-flex items-center gap-2 px-3 py-2 text-[13px] font-medium border transition-colors min-h-[40px]"
                    style={{
                      borderRadius: "var(--adm-radius-ctrl)",
                      backgroundColor: active
                        ? "var(--adm-selected)"
                        : "var(--adm-surface)",
                      borderColor: active
                        ? "var(--adm-accent)"
                        : "var(--adm-border-strong)",
                      color: active ? "var(--adm-text)" : "var(--adm-text-secondary)",
                    }}
                  >
                    <span
                      className="h-4 w-4 rounded-full border shrink-0 flex items-center justify-center"
                      style={{
                        backgroundColor: preset.swatch,
                        borderColor: "rgba(0,0,0,0.16)",
                      }}
                      aria-hidden="true"
                    >
                      {active && <Check className="h-2.5 w-2.5 text-white" />}
                    </span>
                    <span>{preset.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                role="radio"
                aria-checked={draft.accentPreset === "custom"}
                onClick={() => updateDraft("accentPreset", "custom")}
                className="inline-flex items-center gap-2 px-3 py-2 text-[13px] font-medium border transition-colors min-h-[40px]"
                style={{
                  borderRadius: "var(--adm-radius-ctrl)",
                  backgroundColor:
                    draft.accentPreset === "custom"
                      ? "var(--adm-selected)"
                      : "var(--adm-surface)",
                  borderColor:
                    draft.accentPreset === "custom"
                      ? "var(--adm-accent)"
                      : "var(--adm-border-strong)",
                  color:
                    draft.accentPreset === "custom"
                      ? "var(--adm-text)"
                      : "var(--adm-text-secondary)",
                }}
              >
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>Custom</span>
              </button>
            </div>

            {draft.accentPreset === "custom" && (
              <div
                className="mt-2.5 p-3.5 border space-y-2"
                style={{
                  borderRadius: "var(--adm-radius-ctrl)",
                  backgroundColor: "var(--adm-subtle)",
                  borderColor: isCustomHexInvalid
                    ? "var(--adm-danger-border)"
                    : "var(--adm-border)",
                }}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="custom-accent-hex"
                    className="text-[13px] font-semibold"
                    style={{ color: "var(--adm-text)" }}
                  >
                    Custom hex color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Pick custom accent color"
                      value={
                        customHexCheck.valid && customHexCheck.normalized
                          ? customHexCheck.normalized
                          : draft.customAccentHex
                      }
                      onChange={(e) => handleCustomHexChange(e.target.value)}
                      className="h-9 w-10 rounded cursor-pointer border bg-transparent p-0.5"
                      style={{ borderColor: "var(--adm-border-strong)" }}
                    />
                    <input
                      id="custom-accent-hex"
                      type="text"
                      value={customHexInput}
                      onChange={(e) => handleCustomHexChange(e.target.value)}
                      placeholder="#08654C"
                      maxLength={7}
                      aria-invalid={isCustomHexInvalid}
                      className="adm-input w-32 font-mono text-[13px]"
                    />
                  </div>
                  {customHexCheck.valid && customHexCheck.lightContrast && (
                    <AdminBadge variant="success" className="adm-num">
                      WCAG AA · {customHexCheck.lightContrast}:1
                    </AdminBadge>
                  )}
                </div>
                {isCustomHexInvalid && (
                  <p
                    role="alert"
                    className="flex items-center gap-1.5 text-[12.5px] font-medium m-0"
                    style={{ color: "var(--adm-danger-text)" }}
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {customHexCheck.error}
                  </p>
                )}
              </div>
            )}
          </fieldset>

          {/* Density */}
          <OptionGroup<AdminDensity>
            legend="Interface density"
            value={draft.density}
            locked={isLocked("density")}
            onChange={(v) => updateDraft("density", v)}
            options={[
              { value: "compact", label: "Compact" },
              { value: "comfortable", label: "Comfortable" },
              { value: "spacious", label: "Spacious" },
            ]}
          />

          {/* Sidebar mode */}
          <OptionGroup<AdminSidebarMode>
            legend="Desktop sidebar"
            value={draft.sidebarMode}
            locked={isLocked("sidebarMode")}
            onChange={(v) => updateDraft("sidebarMode", v)}
            options={[
              { value: "expanded", label: "Expanded (248px)" },
              { value: "collapsed", label: "Collapsed rail (72px)" },
              { value: "auto", label: "Automatic" },
            ]}
          />

          {/* Motion */}
          <OptionGroup<AdminMotionMode>
            legend="Motion"
            value={draft.motion}
            locked={isLocked("motion")}
            onChange={(v) => updateDraft("motion", v)}
            options={[
              { value: "system", label: "Follow system setting" },
              { value: "reduced", label: "Reduced motion" },
            ]}
          />
        </div>
      </AdminPanel>

      {/* Advanced Disclosure */}
      <div
        className="adm-panel overflow-hidden"
        style={{ borderColor: "var(--adm-border)" }}
      >
        <button
          type="button"
          aria-expanded={advancedOpen}
          aria-controls="appearance-advanced-panel"
          onClick={() => setAdvancedOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[var(--adm-hover)]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--adm-accent)" }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div
                className="text-[15px] font-semibold"
                style={{ color: "var(--adm-text)" }}
              >
                Advanced customization
              </div>
              <div
                className="text-[12.5px]"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                Typography scale, container width, corners, cards, buttons, tables,
                and dashboard widgets
              </div>
            </div>
          </div>
          {advancedOpen ? (
            <ChevronUp
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--adm-text-secondary)" }}
              aria-hidden="true"
            />
          ) : (
            <ChevronDown
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--adm-text-secondary)" }}
              aria-hidden="true"
            />
          )}
        </button>

        {advancedOpen && (
          <div
            id="appearance-advanced-panel"
            className="border-t divide-y"
            style={{ borderColor: "var(--adm-border)" }}
          >
            {/* Typography & Surfaces */}
            <div className="p-5 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="text-[15px] font-semibold m-0"
                  style={{ color: "var(--adm-text)" }}
                >
                  Typography &amp; Surfaces
                </h3>
                <AdminButton
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    stageSectionReset(
                      [
                        "fontFamily",
                        "textScale",
                        "pageWidth",
                        "corners",
                        "cardStyle",
                        "buttonStyle",
                      ],
                      "Typography & Surfaces",
                    )
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset section
                </AdminButton>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <OptionGroup<AdminFontFamily>
                  legend="Font family"
                  value={draft.fontFamily}
                  locked={isLocked("fontFamily")}
                  onChange={(v) => updateDraft("fontFamily", v)}
                  options={[
                    { value: "brand", label: "Brand font (Open Sans)" },
                    { value: "system", label: "System sans" },
                  ]}
                />

                <OptionGroup<AdminTextScale>
                  legend="Reading scale"
                  value={draft.textScale}
                  locked={isLocked("textScale")}
                  onChange={(v) => updateDraft("textScale", v)}
                  options={[
                    { value: "sm", label: "Small" },
                    { value: "default", label: "Default" },
                    { value: "lg", label: "Large" },
                  ]}
                />

                <OptionGroup<AdminPageWidth>
                  legend="Page width"
                  value={draft.pageWidth}
                  locked={isLocked("pageWidth")}
                  onChange={(v) => updateDraft("pageWidth", v)}
                  options={[
                    { value: "contained", label: "Contained (1280px)" },
                    { value: "fluid", label: "Fluid (100%)" },
                  ]}
                />

                <OptionGroup<AdminCornerStyle>
                  legend="Corner radius"
                  value={draft.corners}
                  locked={isLocked("corners")}
                  onChange={(v) => updateDraft("corners", v)}
                  options={[
                    { value: "subtle", label: "Subtle" },
                    { value: "rounded", label: "Rounded" },
                    { value: "soft", label: "Soft" },
                  ]}
                />

                <OptionGroup<AdminCardStyle>
                  legend="Panel elevation"
                  value={draft.cardStyle}
                  locked={isLocked("cardStyle")}
                  onChange={(v) => updateDraft("cardStyle", v)}
                  options={[
                    { value: "flat", label: "Flat border" },
                    { value: "elevated", label: "Restrained shadow" },
                  ]}
                />

                <OptionGroup<AdminButtonStyle>
                  legend="Primary button treatment"
                  value={draft.buttonStyle}
                  locked={isLocked("buttonStyle")}
                  onChange={(v) => updateDraft("buttonStyle", v)}
                  options={[
                    { value: "solid", label: "Solid accent" },
                    { value: "soft", label: "Soft tinted" },
                  ]}
                />
              </div>
            </div>

            {/* Tables */}
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="text-[15px] font-semibold m-0 flex items-center gap-2"
                  style={{ color: "var(--adm-text)" }}
                >
                  <Table2 className="h-4 w-4" aria-hidden="true" />
                  Tables &amp; Lists
                </h3>
                <AdminButton
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    stageSectionReset(
                      [
                        "tableStriped",
                        "tableStickyHeader",
                        "tablePageSize",
                        "tableModules",
                      ],
                      "Tables & Lists",
                    )
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset section
                </AdminButton>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className="flex items-center justify-between gap-3 p-3.5 border rounded-[var(--adm-radius-ctrl)]"
                  style={{ borderColor: "var(--adm-border)" }}
                >
                  <label htmlFor="pref-table-striped" className="cursor-pointer flex-1 min-w-0">
                    <span className="block text-[13.5px] font-semibold">
                      Alternating row tint
                    </span>
                    <span
                      className="block text-[12.5px]"
                      style={{ color: "var(--adm-text-secondary)" }}
                    >
                      Subtle zebra shading across wide tables
                    </span>
                  </label>
                  <AdminSwitch
                    id="pref-table-striped"
                    checked={draft.tableStriped}
                    onCheckedChange={(checked) =>
                      updateDraft("tableStriped", checked)
                    }
                  />
                </div>

                <div
                  className="flex items-center justify-between gap-3 p-3.5 border rounded-[var(--adm-radius-ctrl)]"
                  style={{ borderColor: "var(--adm-border)" }}
                >
                  <label htmlFor="pref-table-sticky" className="cursor-pointer flex-1 min-w-0">
                    <span className="block text-[13.5px] font-semibold">
                      Sticky table headers
                    </span>
                    <span
                      className="block text-[12.5px]"
                      style={{ color: "var(--adm-text-secondary)" }}
                    >
                      Keep column labels visible while scrolling long lists
                    </span>
                  </label>
                  <AdminSwitch
                    id="pref-table-sticky"
                    checked={draft.tableStickyHeader}
                    onCheckedChange={(checked) =>
                      updateDraft("tableStickyHeader", checked)
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="default-table-page-size"
                    className="text-[13px] font-semibold whitespace-nowrap"
                    style={{ color: "var(--adm-text)" }}
                  >
                    Default page size
                  </label>
                  <AdminSelect
                    id="default-table-page-size"
                    ariaLabel="Default table page size"
                    value={String(draft.tablePageSize)}
                    onValueChange={(v) =>
                      updateDraft(
                        "tablePageSize",
                        Number(v) as AdminPageSize,
                      )
                    }
                    className="w-[126px]"
                    options={[
                      { value: "10", label: "10 rows" },
                      { value: "25", label: "25 rows" },
                      { value: "50", label: "50 rows" },
                      { value: "100", label: "100 rows" },
                    ]}
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className="text-[12.5px]"
                    style={{ color: "var(--adm-text-secondary)" }}
                  >
                    Per-module columns:{" "}
                    <strong style={{ color: "var(--adm-text)" }}>
                      {customModuleCount === 0
                        ? "All defaults"
                        : `${customModuleCount} customized`}
                    </strong>
                  </span>
                  {customModuleCount > 0 && (
                    <AdminButton
                      variant="outline"
                      size="sm"
                      onClick={() => updateDraft("tableModules", {})}
                    >
                      Reset column layouts
                    </AdminButton>
                  )}
                </div>
              </div>
            </div>

            {/* Dashboard Widgets */}
            <div id="dashboard-widgets" className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3
                    className="text-[15px] font-semibold m-0 flex items-center gap-2"
                    style={{ color: "var(--adm-text)" }}
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Dashboard widgets
                  </h3>
                  <p
                    className="text-[12.5px] mt-0.5 m-0"
                    style={{ color: "var(--adm-text-secondary)" }}
                  >
                    Show, hide, or reorder sections on the main dashboard using
                    keyboard controls.
                  </p>
                </div>
                <AdminButton
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    updateDraft("dashboardWidgets", DEFAULT_DASHBOARD_WIDGETS)
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset layout
                </AdminButton>
              </div>

              <ul className="space-y-2 m-0 p-0 list-none">
                {draft.dashboardWidgets.map((widget, idx) => {
                  const meta = DASHBOARD_WIDGET_META[widget.id];
                  return (
                    <li
                      key={widget.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 border"
                      style={{
                        borderRadius: "var(--adm-radius-ctrl)",
                        borderColor: "var(--adm-border)",
                        backgroundColor: widget.visible
                          ? "var(--adm-surface)"
                          : "var(--adm-subtle)",
                      }}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <AdminSwitch
                          id={`widget-toggle-${widget.id}`}
                          checked={widget.visible}
                          onCheckedChange={() => toggleWidget(widget.id)}
                          ariaLabel={`Toggle ${meta.label} widget`}
                        />
                        <label
                          htmlFor={`widget-toggle-${widget.id}`}
                          className="min-w-0 cursor-pointer flex-1"
                        >
                          <span
                            className="block text-[13.5px] font-semibold"
                            style={{ color: "var(--adm-text)" }}
                          >
                            {meta.label}
                          </span>
                          <span
                            className="block text-[12px]"
                            style={{ color: "var(--adm-text-secondary)" }}
                          >
                            {meta.description}
                          </span>
                        </label>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <AdminButton
                          variant="outline"
                          size="icon"
                          disabled={idx === 0}
                          aria-label={`Move ${meta.label} up`}
                          onClick={() => moveWidget(idx, -1)}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </AdminButton>
                        <AdminButton
                          variant="outline"
                          size="icon"
                          disabled={idx === draft.dashboardWidgets.length - 1}
                          aria-label={`Move ${meta.label} down`}
                          onClick={() => moveWidget(idx, 1)}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </AdminButton>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Pending Diff Preview & Sticky Commit Bar */}
      {hasChanges && (
        <div
          role="region"
          aria-label="Unsaved appearance changes"
          className="adm-panel p-4 space-y-3 border-2 sticky bottom-3 z-20"
          style={{
            borderColor: "var(--adm-accent)",
            backgroundColor: "var(--adm-surface)",
            boxShadow: "var(--adm-overlay-shadow)",
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p
                className="text-[14px] font-semibold m-0"
                style={{ color: "var(--adm-text)" }}
              >
                {diffs.length} unsaved appearance{" "}
                {diffs.length === 1 ? "change" : "changes"} (live preview active)
              </p>
              <p
                className="text-[12.5px] m-0 mt-0.5"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                Review what will change below before committing to this device.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <AdminButton variant="outline" onClick={handleCancel}>
                <X className="h-4 w-4" aria-hidden="true" />
                Cancel
              </AdminButton>
              <AdminButton
                variant="primary"
                disabled={isCustomHexInvalid}
                onClick={handleSave}
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Save changes
              </AdminButton>
            </div>
          </div>

          <ul
            className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t m-0 p-0 list-none text-[12.5px]"
            style={{ borderColor: "var(--adm-border)" }}
          >
            {diffs.map((d) => (
              <li
                key={d.key}
                className="flex items-center gap-1.5 truncate"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                <span className="font-semibold" style={{ color: "var(--adm-text)" }}>
                  {d.label}:
                </span>
                <span className="line-through opacity-70 truncate">{d.from}</span>
                <span aria-hidden="true">→</span>
                <span
                  className="font-semibold truncate"
                  style={{ color: "var(--adm-accent)" }}
                >
                  {d.to}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

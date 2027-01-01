export const ADMIN_PREFS_VERSION = 1 as const;

export type AdminThemeMode = "system" | "light" | "dark";
export type AdminAccentPreset = "evergreen" | "blue" | "indigo" | "teal" | "custom";
export type AdminFontFamily = "brand" | "system";
export type AdminTextScale = "sm" | "default" | "lg";
export type AdminDensity = "compact" | "comfortable" | "spacious";
export type AdminSidebarMode = "expanded" | "collapsed" | "auto";
export type AdminPageWidth = "contained" | "fluid";
export type AdminCornerStyle = "subtle" | "rounded" | "soft";
export type AdminCardStyle = "flat" | "elevated";
export type AdminButtonStyle = "solid" | "soft";
export type AdminMotionMode = "system" | "reduced";
export type AdminPageSize = 10 | 25 | 50 | 100;

export type DashboardWidgetId =
  | "kpis"
  | "trend"
  | "breakdown"
  | "queue"
  | "popular"
  | "subscribers";

export interface DashboardWidgetConfig {
  id: DashboardWidgetId;
  visible: boolean;
}

export interface ModuleTablePreference {
  hiddenColumns?: string[];
  columnOrder?: string[];
}

export interface AdminPreferences {
  version: typeof ADMIN_PREFS_VERSION;
  theme: AdminThemeMode;
  accentPreset: AdminAccentPreset;
  customAccentHex: string;
  fontFamily: AdminFontFamily;
  textScale: AdminTextScale;
  density: AdminDensity;
  sidebarMode: AdminSidebarMode;
  pageWidth: AdminPageWidth;
  corners: AdminCornerStyle;
  cardStyle: AdminCardStyle;
  buttonStyle: AdminButtonStyle;
  tableStriped: boolean;
  tableStickyHeader: boolean;
  tablePageSize: AdminPageSize;
  tableModules: Record<string, ModuleTablePreference>;
  dashboardWidgets: DashboardWidgetConfig[];
  motion: AdminMotionMode;
}

export interface WorkspacePolicy {
  lockedKeys: Array<keyof AdminPreferences>;
  overrides: Partial<AdminPreferences>;
}

export const WORKSPACE_POLICY: WorkspacePolicy = {
  lockedKeys: [],
  overrides: {},
};

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetConfig[] = [
  { id: "kpis", visible: true },
  { id: "trend", visible: true },
  { id: "breakdown", visible: true },
  { id: "queue", visible: true },
  { id: "popular", visible: true },
  { id: "subscribers", visible: true },
];

export const DASHBOARD_WIDGET_META: Record<
  DashboardWidgetId,
  { label: string; description: string }
> = {
  kpis: {
    label: "Key Metrics",
    description: "Published, draft, scheduled, and subscriber counts",
  },
  trend: {
    label: "Publishing Activity",
    description: "Time-series publishing and update trend",
  },
  breakdown: {
    label: "Topic Distribution",
    description: "Horizontal breakdown across content categories",
  },
  queue: {
    label: "Editorial Work Queue",
    description: "Recently updated records and active drafts",
  },
  popular: {
    label: "Top Readership",
    description: "Most viewed published articles and monographs",
  },
  subscribers: {
    label: "Recent Subscribers",
    description: "Latest verified newsletter sign-ups",
  },
};

export const DEFAULT_ADMIN_PREFERENCES: AdminPreferences = {
  version: ADMIN_PREFS_VERSION,
  theme: "system",
  accentPreset: "evergreen",
  customAccentHex: "#08654C",
  fontFamily: "brand",
  textScale: "default",
  density: "comfortable",
  sidebarMode: "expanded",
  pageWidth: "contained",
  corners: "rounded",
  cardStyle: "flat",
  buttonStyle: "solid",
  tableStriped: false,
  tableStickyHeader: true,
  tablePageSize: 25,
  tableModules: {},
  dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
  motion: "system",
};

export interface DerivedAccentTokens {
  lightPrimary: string;
  lightPrimaryHover: string;
  lightOnPrimary: string;
  lightSelected: string;
  lightSoftBg: string;
  lightSoftText: string;
  lightFocus: string;
  darkPrimary: string;
  darkPrimaryHover: string;
  darkOnPrimary: string;
  darkSelected: string;
  darkSoftBg: string;
  darkSoftText: string;
  darkFocus: string;
}

export const ACCENT_PRESETS: Record<
  Exclude<AdminAccentPreset, "custom">,
  { label: string; swatch: string; tokens: DerivedAccentTokens }
> = {
  evergreen: {
    label: "Evergreen",
    swatch: "#08654C",
    tokens: {
      lightPrimary: "#08654C",
      lightPrimaryHover: "#06513D",
      lightOnPrimary: "#FFFFFF",
      lightSelected: "#E2F3EA",
      lightSoftBg: "#E6F4EC",
      lightSoftText: "#06513D",
      lightFocus: "#08654C",
      darkPrimary: "#8CE6BC",
      darkPrimaryHover: "#A3EDD0",
      darkOnPrimary: "#0C2C20",
      darkSelected: "#1C4032",
      darkSoftBg: "#18362B",
      darkSoftText: "#9BEAC6",
      darkFocus: "#8CE6BC",
    },
  },
  teal: {
    label: "Teal",
    swatch: "#0F6B75",
    tokens: {
      lightPrimary: "#0F6B75",
      lightPrimaryHover: "#0B555E",
      lightOnPrimary: "#FFFFFF",
      lightSelected: "#E2F3F5",
      lightSoftBg: "#E6F4F6",
      lightSoftText: "#0B555E",
      lightFocus: "#0F6B75",
      darkPrimary: "#7ADCE6",
      darkPrimaryHover: "#95E5EE",
      darkOnPrimary: "#08292D",
      darkSelected: "#183D42",
      darkSoftBg: "#153438",
      darkSoftText: "#8FE3EC",
      darkFocus: "#7ADCE6",
    },
  },
  blue: {
    label: "Blue",
    swatch: "#1D5CA8",
    tokens: {
      lightPrimary: "#1D5CA8",
      lightPrimaryHover: "#164A8A",
      lightOnPrimary: "#FFFFFF",
      lightSelected: "#E6F0FC",
      lightSoftBg: "#EBF3FD",
      lightSoftText: "#164A8A",
      lightFocus: "#1D5CA8",
      darkPrimary: "#8EC0FA",
      darkPrimaryHover: "#A8CFFB",
      darkOnPrimary: "#0D2440",
      darkSelected: "#1D3554",
      darkSoftBg: "#192E49",
      darkSoftText: "#9EC9FB",
      darkFocus: "#8EC0FA",
    },
  },
  indigo: {
    label: "Indigo",
    swatch: "#4B49AC",
    tokens: {
      lightPrimary: "#4B49AC",
      lightPrimaryHover: "#3B398C",
      lightOnPrimary: "#FFFFFF",
      lightSelected: "#ECECFB",
      lightSoftBg: "#EFEFFC",
      lightSoftText: "#3B398C",
      lightFocus: "#4B49AC",
      darkPrimary: "#B2B0FF",
      darkPrimaryHover: "#C4C2FF",
      darkOnPrimary: "#1B1A47",
      darkSelected: "#2B2A59",
      darkSoftBg: "#24234D",
      darkSoftText: "#C1BFFF",
      darkFocus: "#B2B0FF",
    },
  },
};

const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export function parseHex(hex: string): [number, number, number] | null {
  const trimmed = hex.trim();
  if (!HEX_PATTERN.test(trimmed)) return null;
  const r = Number.parseInt(trimmed.slice(1, 3), 16);
  const g = Number.parseInt(trimmed.slice(3, 5), 16);
  const b = Number.parseInt(trimmed.slice(5, 7), 16);
  return [r, g, b];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`.toUpperCase();
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const rgb = parseHex(hex);
  if (!rgb) return 0;
  return (
    0.2126 * srgbToLinear(rgb[0]) +
    0.7152 * srgbToLinear(rgb[1]) +
    0.0722 * srgbToLinear(rgb[2])
  );
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function mixHex(baseHex: string, targetHex: string, ratio: number): string {
  const a = parseHex(baseHex);
  const b = parseHex(targetHex);
  if (!a || !b) return baseHex;
  return toHex(
    a[0] + (b[0] - a[0]) * ratio,
    a[1] + (b[1] - a[1]) * ratio,
    a[2] + (b[2] - a[2]) * ratio,
  );
}

export function validateCustomAccentHex(hex: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
  lightContrast?: number;
} {
  const trimmed = hex.trim();
  if (!HEX_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: "Enter a 6-digit hex color like #08654C.",
    };
  }
  const normalized = trimmed.toUpperCase();
  // Ensure the color has readable contrast as a light-mode action against white surface
  const onWhiteContrast = getContrastRatio(normalized, "#FFFFFF");
  if (onWhiteContrast < 4.5) {
    return {
      valid: false,
      normalized,
      lightContrast: Number(onWhiteContrast.toFixed(2)),
      error: `Contrast on white is ${onWhiteContrast.toFixed(1)}:1 (needs at least 4.5:1 for accessible buttons and text). Choose a deeper tone.`,
    };
  }
  return {
    valid: true,
    normalized,
    lightContrast: Number(onWhiteContrast.toFixed(2)),
  };
}

export function deriveAccentTokens(
  preset: AdminAccentPreset,
  customHex: string,
): DerivedAccentTokens {
  if (preset !== "custom") {
    return ACCENT_PRESETS[preset].tokens;
  }

  const check = validateCustomAccentHex(customHex);
  if (!check.valid || !check.normalized) {
    return ACCENT_PRESETS.evergreen.tokens;
  }

  const base = check.normalized;
  const lightOnPrimary =
    getContrastRatio(base, "#FFFFFF") >= getContrastRatio(base, "#0D1412")
      ? "#FFFFFF"
      : "#0D1412";
  const lightPrimaryHover = mixHex(base, "#000000", 0.16);
  const lightSelected = mixHex(base, "#FFFFFF", 0.87);
  const lightSoftBg = mixHex(base, "#FFFFFF", 0.9);
  const lightSoftText = mixHex(base, "#000000", 0.14);

  // Derive accessible bright dark-mode primary (>= 7:1 against #141E1B)
  let darkPrimary = mixHex(base, "#FFFFFF", 0.56);
  for (let step = 0.56; step <= 0.84; step += 0.06) {
    const candidate = mixHex(base, "#FFFFFF", step);
    if (getContrastRatio(candidate, "#141E1B") >= 6.5) {
      darkPrimary = candidate;
      break;
    }
  }
  const darkPrimaryHover = mixHex(darkPrimary, "#FFFFFF", 0.16);
  const darkOnPrimary =
    getContrastRatio(darkPrimary, "#0C1814") >= 4.5 ? "#0C1814" : "#000000";
  const darkSelected = mixHex(base, "#0D1412", 0.68);
  const darkSoftBg = mixHex(base, "#0D1412", 0.74);
  const darkSoftText = mixHex(darkPrimary, "#FFFFFF", 0.12);

  return {
    lightPrimary: base,
    lightPrimaryHover,
    lightOnPrimary,
    lightSelected,
    lightSoftBg,
    lightSoftText,
    lightFocus: base,
    darkPrimary,
    darkPrimaryHover,
    darkOnPrimary,
    darkSelected,
    darkSoftBg,
    darkSoftText,
    darkFocus: darkPrimary,
  };
}

const VALID_THEMES = new Set<AdminThemeMode>(["system", "light", "dark"]);
const VALID_ACCENTS = new Set<AdminAccentPreset>([
  "evergreen",
  "blue",
  "indigo",
  "teal",
  "custom",
]);
const VALID_FONTS = new Set<AdminFontFamily>(["brand", "system"]);
const VALID_SCALES = new Set<AdminTextScale>(["sm", "default", "lg"]);
const VALID_DENSITIES = new Set<AdminDensity>([
  "compact",
  "comfortable",
  "spacious",
]);
const VALID_SIDEBARS = new Set<AdminSidebarMode>([
  "expanded",
  "collapsed",
  "auto",
]);
const VALID_WIDTHS = new Set<AdminPageWidth>(["contained", "fluid"]);
const VALID_CORNERS = new Set<AdminCornerStyle>(["subtle", "rounded", "soft"]);
const VALID_CARDS = new Set<AdminCardStyle>(["flat", "elevated"]);
const VALID_BUTTONS = new Set<AdminButtonStyle>(["solid", "soft"]);
const VALID_MOTIONS = new Set<AdminMotionMode>(["system", "reduced"]);
const VALID_PAGE_SIZES = new Set<AdminPageSize>([10, 25, 50, 100]);
const VALID_WIDGET_IDS = new Set<DashboardWidgetId>(
  DEFAULT_DASHBOARD_WIDGETS.map((w) => w.id),
);

function sanitizeDashboardWidgets(raw: unknown): DashboardWidgetConfig[] {
  if (!Array.isArray(raw)) return DEFAULT_DASHBOARD_WIDGETS;
  const seen = new Set<DashboardWidgetId>();
  const cleaned: DashboardWidgetConfig[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      VALID_WIDGET_IDS.has((item as any).id) &&
      !seen.has((item as any).id)
    ) {
      const id = (item as any).id as DashboardWidgetId;
      seen.add(id);
      cleaned.push({ id, visible: Boolean((item as any).visible) });
    }
  }
  // Append any newly added widgets not yet present in saved state
  for (const fallback of DEFAULT_DASHBOARD_WIDGETS) {
    if (!seen.has(fallback.id)) cleaned.push(fallback);
  }
  return cleaned;
}

function sanitizeTableModules(
  raw: unknown,
): Record<string, ModuleTablePreference> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, ModuleTablePreference> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[a-z0-9_-]{1,40}$/i.test(key)) continue;
    if (!val || typeof val !== "object" || Array.isArray(val)) continue;
    const mod = val as Record<string, unknown>;
    const hiddenColumns = Array.isArray(mod.hiddenColumns)
      ? mod.hiddenColumns
          .filter((x): x is string => typeof x === "string" && x.length <= 40)
          .slice(0, 30)
      : undefined;
    const columnOrder = Array.isArray(mod.columnOrder)
      ? mod.columnOrder
          .filter((x): x is string => typeof x === "string" && x.length <= 40)
          .slice(0, 30)
      : undefined;
    result[key] = { hiddenColumns, columnOrder };
  }
  return result;
}

export function sanitizeAdminPreferences(
  input: unknown,
): AdminPreferences {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ...DEFAULT_ADMIN_PREFERENCES };
  }

  const raw = input as Record<string, unknown>;
  const accentPreset = VALID_ACCENTS.has(raw.accentPreset as AdminAccentPreset)
    ? (raw.accentPreset as AdminAccentPreset)
    : DEFAULT_ADMIN_PREFERENCES.accentPreset;

  const customHexCheck =
    typeof raw.customAccentHex === "string"
      ? validateCustomAccentHex(raw.customAccentHex)
      : { valid: false };

  return {
    version: ADMIN_PREFS_VERSION,
    theme: VALID_THEMES.has(raw.theme as AdminThemeMode)
      ? (raw.theme as AdminThemeMode)
      : DEFAULT_ADMIN_PREFERENCES.theme,
    accentPreset:
      accentPreset === "custom" && !customHexCheck.valid
        ? "evergreen"
        : accentPreset,
    customAccentHex: customHexCheck.valid && customHexCheck.normalized
      ? customHexCheck.normalized
      : DEFAULT_ADMIN_PREFERENCES.customAccentHex,
    fontFamily: VALID_FONTS.has(raw.fontFamily as AdminFontFamily)
      ? (raw.fontFamily as AdminFontFamily)
      : DEFAULT_ADMIN_PREFERENCES.fontFamily,
    textScale: VALID_SCALES.has(raw.textScale as AdminTextScale)
      ? (raw.textScale as AdminTextScale)
      : DEFAULT_ADMIN_PREFERENCES.textScale,
    density: VALID_DENSITIES.has(raw.density as AdminDensity)
      ? (raw.density as AdminDensity)
      : DEFAULT_ADMIN_PREFERENCES.density,
    sidebarMode: VALID_SIDEBARS.has(raw.sidebarMode as AdminSidebarMode)
      ? (raw.sidebarMode as AdminSidebarMode)
      : DEFAULT_ADMIN_PREFERENCES.sidebarMode,
    pageWidth: VALID_WIDTHS.has(raw.pageWidth as AdminPageWidth)
      ? (raw.pageWidth as AdminPageWidth)
      : DEFAULT_ADMIN_PREFERENCES.pageWidth,
    corners: VALID_CORNERS.has(raw.corners as AdminCornerStyle)
      ? (raw.corners as AdminCornerStyle)
      : DEFAULT_ADMIN_PREFERENCES.corners,
    cardStyle: VALID_CARDS.has(raw.cardStyle as AdminCardStyle)
      ? (raw.cardStyle as AdminCardStyle)
      : DEFAULT_ADMIN_PREFERENCES.cardStyle,
    buttonStyle: VALID_BUTTONS.has(raw.buttonStyle as AdminButtonStyle)
      ? (raw.buttonStyle as AdminButtonStyle)
      : DEFAULT_ADMIN_PREFERENCES.buttonStyle,
    tableStriped:
      typeof raw.tableStriped === "boolean"
        ? raw.tableStriped
        : DEFAULT_ADMIN_PREFERENCES.tableStriped,
    tableStickyHeader:
      typeof raw.tableStickyHeader === "boolean"
        ? raw.tableStickyHeader
        : DEFAULT_ADMIN_PREFERENCES.tableStickyHeader,
    tablePageSize: VALID_PAGE_SIZES.has(raw.tablePageSize as AdminPageSize)
      ? (raw.tablePageSize as AdminPageSize)
      : DEFAULT_ADMIN_PREFERENCES.tablePageSize,
    tableModules: sanitizeTableModules(raw.tableModules),
    dashboardWidgets: sanitizeDashboardWidgets(raw.dashboardWidgets),
    motion: VALID_MOTIONS.has(raw.motion as AdminMotionMode)
      ? (raw.motion as AdminMotionMode)
      : DEFAULT_ADMIN_PREFERENCES.motion,
  };
}

/**
 * Resolves effective admin preferences in strict precedence order:
 * Defaults -> Personal saved -> Temporary preview -> Locked workspace policy
 */
export function resolveAdminPreferences(
  personal: Partial<AdminPreferences> | null,
  preview: Partial<AdminPreferences> | null = null,
  policy: WorkspacePolicy = WORKSPACE_POLICY,
): AdminPreferences {
  const merged = sanitizeAdminPreferences({
    ...DEFAULT_ADMIN_PREFERENCES,
    ...(personal || {}),
    ...(preview || {}),
  });

  if (policy.lockedKeys.length === 0) return merged;

  const enforced: Record<string, unknown> = { ...merged };
  for (const key of policy.lockedKeys) {
    if (key in policy.overrides && policy.overrides[key] !== undefined) {
      enforced[key] = policy.overrides[key];
    }
  }
  return sanitizeAdminPreferences(enforced);
}

export function getAdminPrefsStorageKey(
  userIdentifier?: string | null,
  workspaceId = "supplementdecoded",
): string {
  const safeUser = (userIdentifier || "anonymous")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9@._-]/g, "_");
  return `sd-admin-prefs:v${ADMIN_PREFS_VERSION}:${workspaceId}:${safeUser}`;
}

export function loadStoredAdminPreferences(
  userIdentifier?: string | null,
): AdminPreferences {
  if (typeof window === "undefined") return { ...DEFAULT_ADMIN_PREFERENCES };
  try {
    const key = getAdminPrefsStorageKey(userIdentifier);
    const raw = window.localStorage.getItem(key);
    if (!raw) return { ...DEFAULT_ADMIN_PREFERENCES };
    const parsed = JSON.parse(raw);
    return sanitizeAdminPreferences(parsed);
  } catch {
    return { ...DEFAULT_ADMIN_PREFERENCES };
  }
}

export function saveStoredAdminPreferences(
  prefs: AdminPreferences,
  userIdentifier?: string | null,
): boolean {
  if (typeof window === "undefined") return false;
  try {
    const key = getAdminPrefsStorageKey(userIdentifier);
    const safe = sanitizeAdminPreferences(prefs);
    window.localStorage.setItem(key, JSON.stringify(safe));
    return true;
  } catch {
    return false;
  }
}

export function computeAdminCssVariables(
  prefs: AdminPreferences,
  isDark: boolean,
): Record<string, string> {
  const accent = deriveAccentTokens(prefs.accentPreset, prefs.customAccentHex);

  const corners =
    prefs.corners === "subtle"
      ? { ctrl: "6px", panel: "10px", dialog: "14px" }
      : prefs.corners === "soft"
        ? { ctrl: "12px", panel: "18px", dialog: "22px" }
        : { ctrl: "8px", panel: "14px", dialog: "18px" };

  const density =
    prefs.density === "compact"
      ? { rowPy: "8px", cellPx: "12px", cardPad: "16px", gap: "16px" }
      : prefs.density === "spacious"
        ? { rowPy: "16px", cellPx: "18px", cardPad: "24px", gap: "24px" }
        : { rowPy: "12px", cellPx: "16px", cardPad: "20px", gap: "20px" };

  const textScale =
    prefs.textScale === "sm"
      ? "0.92"
      : prefs.textScale === "lg"
        ? "1.08"
        : "1";

  const font =
    prefs.fontFamily === "system"
      ? '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
      : '"Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  return {
    "--adm-accent": isDark ? accent.darkPrimary : accent.lightPrimary,
    "--adm-accent-hover": isDark
      ? accent.darkPrimaryHover
      : accent.lightPrimaryHover,
    "--adm-on-accent": isDark ? accent.darkOnPrimary : accent.lightOnPrimary,
    "--adm-selected": isDark ? accent.darkSelected : accent.lightSelected,
    "--adm-accent-soft": isDark ? accent.darkSoftBg : accent.lightSoftBg,
    "--adm-accent-soft-text": isDark
      ? accent.darkSoftText
      : accent.lightSoftText,
    "--adm-focus": isDark ? accent.darkFocus : accent.lightFocus,
    "--adm-radius-ctrl": corners.ctrl,
    "--adm-radius-panel": corners.panel,
    "--adm-radius-dialog": corners.dialog,
    "--adm-row-py": density.rowPy,
    "--adm-cell-px": density.cellPx,
    "--adm-card-pad": density.cardPad,
    "--adm-section-gap": density.gap,
    "--adm-scale": textScale,
    "--adm-font": font,
    "--adm-container-max":
      prefs.pageWidth === "fluid" ? "100%" : "1280px",
    "--adm-card-shadow":
      prefs.cardStyle === "elevated"
        ? isDark
          ? "0 4px 16px -6px rgba(0,0,0,0.45), 0 1px 3px rgba(0,0,0,0.28)"
          : "0 4px 16px -8px rgba(20,37,31,0.12), 0 1px 3px rgba(20,37,31,0.06)"
        : "none",
  };
}

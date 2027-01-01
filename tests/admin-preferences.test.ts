import assert from "node:assert/strict";
import {
  ADMIN_PREFS_VERSION,
  DEFAULT_ADMIN_PREFERENCES,
  DEFAULT_DASHBOARD_WIDGETS,
  computeAdminCssVariables,
  deriveAccentTokens,
  getAdminPrefsStorageKey,
  getContrastRatio,
  resolveAdminPreferences,
  sanitizeAdminPreferences,
  validateCustomAccentHex,
  type WorkspacePolicy,
} from "../lib/admin-preferences";

function run() {
  // 1. Custom hex validation rejects malformed, injection strings, and low-contrast colors
  const badCss = validateCustomAccentHex("#08654C; background: url(javascript:alert(1))");
  assert.equal(badCss.valid, false, "CSS injection payload must be rejected");

  const lowContrast = validateCustomAccentHex("#FFFF00");
  assert.equal(lowContrast.valid, false, "Bright yellow fails 4.5:1 contrast on white");
  assert.ok((lowContrast.lightContrast ?? 0) < 4.5);

  const validEvergreen = validateCustomAccentHex("#08654c");
  assert.equal(validEvergreen.valid, true);
  assert.equal(validEvergreen.normalized, "#08654C");
  assert.ok((validEvergreen.lightContrast ?? 0) >= 4.5);

  // 2. Derived tokens maintain readable light & dark contrast
  const derived = deriveAccentTokens("custom", "#1D4ED8");
  assert.ok(
    getContrastRatio(derived.lightPrimary, derived.lightOnPrimary) >= 4.5,
    "Light custom button contrast >= 4.5",
  );
  assert.ok(
    getContrastRatio(derived.darkPrimary, "#141E1B") >= 4.5,
    "Dark custom accent visible on dark surface",
  );
  assert.ok(
    getContrastRatio(derived.darkPrimary, derived.darkOnPrimary) >= 4.5,
    "Dark custom button foreground contrast >= 4.5",
  );

  // 3. Corrupt / hostile storage payloads sanitize safely back to defaults
  const sanitized = sanitizeAdminPreferences({
    version: 999,
    theme: "neon-purple",
    accentPreset: "custom",
    customAccentHex: "#FFFFFF", // low contrast -> must downgrade accentPreset to evergreen
    density: "<script>alert(1)</script>",
    tablePageSize: 9999,
    dashboardWidgets: [
      { id: "queue", visible: false },
      { id: "invalid-widget", visible: true },
      { id: "queue", visible: true }, // duplicate ignored
    ],
    tableModules: {
      "valid_mod": { hiddenColumns: ["views"], columnOrder: ["title", "status"] },
      "bad<script>": { hiddenColumns: ["x"] },
    },
  });

  assert.equal(sanitized.version, ADMIN_PREFS_VERSION);
  assert.equal(sanitized.theme, "system");
  assert.equal(sanitized.accentPreset, "evergreen");
  assert.equal(sanitized.density, "comfortable");
  assert.equal(sanitized.tablePageSize, 25);
  assert.equal(sanitized.dashboardWidgets.length, DEFAULT_DASHBOARD_WIDGETS.length);
  assert.equal(sanitized.dashboardWidgets[0].id, "queue");
  assert.equal(sanitized.dashboardWidgets[0].visible, false);
  assert.ok("valid_mod" in sanitized.tableModules);
  assert.ok(!("bad<script>" in sanitized.tableModules));

  // 4. Precedence order: Defaults -> Personal -> Temporary Preview -> Locked Workspace Policy
  const policy: WorkspacePolicy = {
    lockedKeys: ["motion"],
    overrides: { motion: "reduced" },
  };
  const resolved = resolveAdminPreferences(
    { theme: "dark", density: "compact", motion: "system" },
    { accentPreset: "indigo", motion: "system" },
    policy,
  );
  assert.equal(resolved.theme, "dark", "Personal preference preserved");
  assert.equal(resolved.density, "compact", "Personal density preserved");
  assert.equal(resolved.accentPreset, "indigo", "Temporary preview overrides personal");
  assert.equal(resolved.motion, "reduced", "Locked workspace policy overrides personal and preview");

  // 5. Account-scoped storage key isolation
  const keyA = getAdminPrefsStorageKey("alice@supplementdecoded.com");
  const keyB = getAdminPrefsStorageKey("bob@supplementdecoded.com");
  assert.notEqual(keyA, keyB, "Different admin accounts must use isolated storage keys");
  assert.ok(keyA.startsWith("sd-admin-prefs:v1:supplementdecoded:"));

  // 6. CSS variables compute cleanly for light & dark without unsafe strings
  const lightVars = computeAdminCssVariables(DEFAULT_ADMIN_PREFERENCES, false);
  const darkVars = computeAdminCssVariables(
    { ...DEFAULT_ADMIN_PREFERENCES, accentPreset: "teal", density: "compact", pageWidth: "fluid" },
    true,
  );
  assert.equal(lightVars["--adm-accent"], "#08654C");
  assert.equal(lightVars["--adm-container-max"], "1280px");
  assert.equal(darkVars["--adm-accent"], "#7ADCE6");
  assert.equal(darkVars["--adm-row-py"], "8px");
  assert.equal(darkVars["--adm-container-max"], "100%");

  console.log("ALL ADMIN PREFERENCES TESTS PASSED (6 suites)");
}

run();

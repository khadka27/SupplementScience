"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  type AdminPreferences,
  type ModuleTablePreference,
  DEFAULT_ADMIN_PREFERENCES,
  WORKSPACE_POLICY,
  computeAdminCssVariables,
  getAdminPrefsStorageKey,
  loadStoredAdminPreferences,
  resolveAdminPreferences,
  sanitizeAdminPreferences,
  saveStoredAdminPreferences,
} from "@/lib/admin-preferences";

interface AdminThemeContextValue {
  savedPreferences: AdminPreferences;
  previewPreferences: Partial<AdminPreferences> | null;
  preferences: AdminPreferences;
  resolvedDark: boolean;
  storageAvailable: boolean;
  userScopeId: string;
  lockedKeys: Array<keyof AdminPreferences>;
  savePreferences: (next: AdminPreferences) => boolean;
  patchPreferences: (partial: Partial<AdminPreferences>) => boolean;
  setPreviewPreferences: (draft: Partial<AdminPreferences> | null) => void;
  resetPreferences: (keys?: Array<keyof AdminPreferences>) => boolean;
  updateModuleTablePref: (
    moduleKey: string,
    patch: ModuleTablePreference,
  ) => void;
  toggleSidebarCollapsed: (currentlyCollapsed?: boolean) => void;
  toggleTheme: () => void;
}

const AdminThemeContext = createContext<AdminThemeContextValue | null>(null);

export function AdminThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const { theme: nextTheme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const hasExplicitAdminThemeRef = useRef(false);
  const themeBeforePreviewRef = useRef<string | null>(null);

  const userScopeId = useMemo(() => {
    const user = session?.user as
      | { id?: string; email?: string | null; name?: string | null }
      | undefined;
    return user?.id || user?.email || user?.name || "default";
  }, [session?.user]);

  const [savedPreferences, setSavedPreferences] = useState<AdminPreferences>(
    () => ({ ...DEFAULT_ADMIN_PREFERENCES }),
  );
  const [previewPreferences, setPreviewPreferencesState] =
    useState<Partial<AdminPreferences> | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    setMounted(true);
    try {
      const testKey = "__sd_admin_storage_test__";
      window.localStorage.setItem(testKey, "1");
      window.localStorage.removeItem(testKey);
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, []);

  // Load account-scoped preferences once session settles (never clobbering public theme if none stored)
  useEffect(() => {
    if (!mounted || status === "loading") return;
    let hasStored = false;
    try {
      hasStored = Boolean(
        window.localStorage.getItem(getAdminPrefsStorageKey(userScopeId)),
      );
    } catch {
      hasStored = false;
    }

    const loaded = loadStoredAdminPreferences(userScopeId);
    hasExplicitAdminThemeRef.current = hasStored;
    setSavedPreferences(loaded);
    setPreviewPreferencesState(null);
    setPrefsLoaded(true);

    if (hasStored) {
      setTheme(loaded.theme);
    }
  }, [mounted, status, userScopeId, setTheme]);

  const preferences = useMemo(
    () =>
      resolveAdminPreferences(
        savedPreferences,
        previewPreferences,
        WORKSPACE_POLICY,
      ),
    [savedPreferences, previewPreferences],
  );

  // Only push theme changes to next-themes when previewing or after an explicit admin preference is active
  useEffect(() => {
    if (!mounted || !prefsLoaded) return;
    if (!previewPreferences && !hasExplicitAdminThemeRef.current) return;
    if (preferences.theme === "light" && nextTheme !== "light") {
      setTheme("light");
    } else if (preferences.theme === "dark" && nextTheme !== "dark") {
      setTheme("dark");
    } else if (preferences.theme === "system" && nextTheme !== "system") {
      setTheme("system");
    }
  }, [
    mounted,
    prefsLoaded,
    previewPreferences,
    preferences.theme,
    nextTheme,
    setTheme,
  ]);

  const resolvedDark = useMemo(() => {
    if (!mounted) return false;
    if (previewPreferences?.theme === "dark") return true;
    if (previewPreferences?.theme === "light") return false;
    if (hasExplicitAdminThemeRef.current) {
      if (preferences.theme === "dark") return true;
      if (preferences.theme === "light") return false;
    }
    return resolvedTheme === "dark";
  }, [mounted, previewPreferences, preferences.theme, resolvedTheme]);

  const cssVars = useMemo(
    () => computeAdminCssVariables(preferences, resolvedDark),
    [preferences, resolvedDark],
  );

  // Mirror admin custom properties onto document.body so Radix portals inherit exact tokens,
  // and clean them up completely on unmount so public routes remain untouched.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const body = document.body;
    body.classList.add("sd-admin-active");
    body.setAttribute("data-adm-theme", resolvedDark ? "dark" : "light");
    body.setAttribute("data-adm-buttons", preferences.buttonStyle);
    body.setAttribute("data-adm-motion", preferences.motion);

    const appliedKeys = Object.keys(cssVars);
    for (const [k, v] of Object.entries(cssVars)) {
      body.style.setProperty(k, v);
    }

    return () => {
      body.classList.remove("sd-admin-active");
      body.removeAttribute("data-adm-theme");
      body.removeAttribute("data-adm-buttons");
      body.removeAttribute("data-adm-motion");
      for (const k of appliedKeys) {
        body.style.removeProperty(k);
      }
    };
  }, [cssVars, resolvedDark, preferences.buttonStyle, preferences.motion]);

  const savePreferences = useCallback(
    (next: AdminPreferences) => {
      const safe = resolveAdminPreferences(next, null, WORKSPACE_POLICY);
      hasExplicitAdminThemeRef.current = true;
      setSavedPreferences(safe);
      setPreviewPreferencesState(null);
      setTheme(safe.theme);
      return saveStoredAdminPreferences(safe, userScopeId);
    },
    [userScopeId, setTheme],
  );

  const patchPreferences = useCallback(
    (partial: Partial<AdminPreferences>) => {
      let ok = false;
      if (partial.theme) {
        hasExplicitAdminThemeRef.current = true;
        setTheme(partial.theme);
      }
      setSavedPreferences((prev) => {
        const merged = sanitizeAdminPreferences({ ...prev, ...partial });
        const safe = resolveAdminPreferences(merged, null, WORKSPACE_POLICY);
        ok = saveStoredAdminPreferences(safe, userScopeId);
        return safe;
      });
      setPreviewPreferencesState((prev) =>
        prev ? { ...prev, ...partial } : prev,
      );
      return ok;
    },
    [userScopeId, setTheme],
  );

  const setPreviewPreferences = useCallback(
    (draft: Partial<AdminPreferences> | null) => {
      if (draft?.theme) {
        if (themeBeforePreviewRef.current === null) {
          themeBeforePreviewRef.current = nextTheme || "system";
        }
        setTheme(draft.theme);
      } else if (draft === null) {
        if (hasExplicitAdminThemeRef.current) {
          setTheme(savedPreferences.theme);
        } else if (themeBeforePreviewRef.current !== null) {
          setTheme(themeBeforePreviewRef.current);
        }
        themeBeforePreviewRef.current = null;
      }
      setPreviewPreferencesState(draft);
    },
    [nextTheme, savedPreferences.theme, setTheme],
  );

  const resetPreferences = useCallback(
    (keys?: Array<keyof AdminPreferences>) => {
      if (!keys || keys.length === 0) {
        return savePreferences({ ...DEFAULT_ADMIN_PREFERENCES });
      }
      const next: Record<string, unknown> = { ...savedPreferences };
      for (const key of keys) {
        next[key] = DEFAULT_ADMIN_PREFERENCES[key];
      }
      return savePreferences(sanitizeAdminPreferences(next));
    },
    [savedPreferences, savePreferences],
  );

  const updateModuleTablePref = useCallback(
    (moduleKey: string, patch: ModuleTablePreference) => {
      setSavedPreferences((prev) => {
        const nextModules = {
          ...prev.tableModules,
          [moduleKey]: {
            ...prev.tableModules[moduleKey],
            ...patch,
          },
        };
        const safe = resolveAdminPreferences(
          { ...prev, tableModules: nextModules },
          null,
          WORKSPACE_POLICY,
        );
        saveStoredAdminPreferences(safe, userScopeId);
        return safe;
      });
    },
    [userScopeId],
  );

  const toggleSidebarCollapsed = useCallback(
    (currentlyCollapsed?: boolean) => {
      let nextMode: "expanded" | "collapsed" = "collapsed";
      setSavedPreferences((prev) => {
        nextMode =
          currentlyCollapsed !== undefined
            ? currentlyCollapsed
              ? "expanded"
              : "collapsed"
            : prev.sidebarMode === "collapsed"
              ? "expanded"
              : "collapsed";
        const safe = resolveAdminPreferences(
          { ...prev, sidebarMode: nextMode },
          null,
          WORKSPACE_POLICY,
        );
        saveStoredAdminPreferences(safe, userScopeId);
        return safe;
      });
      setPreviewPreferencesState((prev) =>
        prev ? { ...prev, sidebarMode: nextMode } : prev,
      );
    },
    [userScopeId],
  );

  const toggleTheme = useCallback(() => {
    const next = resolvedDark ? "light" : "dark";
    patchPreferences({ theme: next });
  }, [resolvedDark, patchPreferences]);

  const value = useMemo<AdminThemeContextValue>(
    () => ({
      savedPreferences,
      previewPreferences,
      preferences,
      resolvedDark,
      storageAvailable,
      userScopeId,
      lockedKeys: WORKSPACE_POLICY.lockedKeys,
      savePreferences,
      patchPreferences,
      setPreviewPreferences,
      resetPreferences,
      updateModuleTablePref,
      toggleSidebarCollapsed,
      toggleTheme,
    }),
    [
      savedPreferences,
      previewPreferences,
      preferences,
      resolvedDark,
      storageAvailable,
      userScopeId,
      savePreferences,
      patchPreferences,
      setPreviewPreferences,
      resetPreferences,
      updateModuleTablePref,
      toggleSidebarCollapsed,
      toggleTheme,
    ],
  );

  return (
    <AdminThemeContext.Provider value={value}>
      <div
        className="sd-admin-root min-h-screen w-full"
        style={cssVars as React.CSSProperties}
        data-adm-theme={resolvedDark ? "dark" : "light"}
        data-adm-density={preferences.density}
        data-adm-buttons={preferences.buttonStyle}
        data-adm-motion={preferences.motion}
        data-adm-corners={preferences.corners}
        data-adm-cards={preferences.cardStyle}
      >
        {children}
      </div>
    </AdminThemeContext.Provider>
  );
}

export function useAdminPreferences(): AdminThemeContextValue {
  const ctx = useContext(AdminThemeContext);
  if (!ctx) {
    throw new Error(
      "useAdminPreferences must be used within AdminThemeProvider",
    );
  }
  return ctx;
}

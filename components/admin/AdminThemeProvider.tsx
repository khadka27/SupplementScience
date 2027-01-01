"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import {
  type AdminPreferences,
  type ModuleTablePreference,
  DEFAULT_ADMIN_PREFERENCES,
  WORKSPACE_POLICY,
  computeAdminCssVariables,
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

/**
 * Scoped admin theme & preference provider.
 * Deliberately NEVER mutates next-themes (localStorage.theme / <html class="dark">)
 * so public website theme toggles and open public tabs are 100% isolated from admin
 * preferences and can never snap back across tabs.
 */
export function AdminThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const [mounted, setMounted] = useState(false);
  const [systemDark, setSystemDark] = useState(false);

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

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Load account-scoped admin preferences whenever the signed-in user settles
  useEffect(() => {
    if (!mounted || status === "loading") return;
    const loaded = loadStoredAdminPreferences(userScopeId);
    setSavedPreferences(loaded);
    setPreviewPreferencesState(null);
  }, [mounted, status, userScopeId]);

  const preferences = useMemo(
    () =>
      resolveAdminPreferences(
        savedPreferences,
        previewPreferences,
        WORKSPACE_POLICY,
      ),
    [savedPreferences, previewPreferences],
  );

  const resolvedDark = useMemo(() => {
    if (!mounted) return false;
    if (preferences.theme === "dark") return true;
    if (preferences.theme === "light") return false;
    return systemDark;
  }, [mounted, preferences.theme, systemDark]);

  const cssVars = useMemo(
    () => computeAdminCssVariables(preferences, resolvedDark),
    [preferences, resolvedDark],
  );

  // Mirror admin custom properties onto document.body so Radix portals inherit exact
  // scoped admin tokens, and clean them up completely on unmount.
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
      setSavedPreferences(safe);
      setPreviewPreferencesState(null);
      return saveStoredAdminPreferences(safe, userScopeId);
    },
    [userScopeId],
  );

  const patchPreferences = useCallback(
    (partial: Partial<AdminPreferences>) => {
      let ok = false;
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
    [userScopeId],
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
      setPreviewPreferences: setPreviewPreferencesState,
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
      resetPreferences,
      updateModuleTablePref,
      toggleSidebarCollapsed,
      toggleTheme,
    ],
  );

  return (
    <AdminThemeContext.Provider value={value}>
      <div
        className={cn("sd-admin-root min-h-screen w-full", resolvedDark && "dark")}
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

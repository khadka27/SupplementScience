"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AdminSidebar } from "./AdminSidebar";
import { AdminNavbar } from "./AdminNavbar";
import { AdminCommandPalette } from "./AdminCommandPalette";
import { useAdminPreferences } from "./AdminThemeProvider";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminShell({ children }: AdminLayoutProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { preferences, toggleSidebarCollapsed } = useAdminPreferences();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(1440);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/admin/login");
    }
  }, [status, router]);

  useEffect(() => {
    const syncWidth = () => setViewportWidth(window.innerWidth);
    syncWidth();
    window.addEventListener("resize", syncWidth, { passive: true });
    return () => window.removeEventListener("resize", syncWidth);
  }, []);

  if (status === "loading") {
    return (
      <div
        className="flex h-screen items-center justify-center"
        style={{ backgroundColor: "var(--adm-canvas)" }}
      >
        <div className="flex flex-col items-center gap-3">
          <Loader2
            className="h-7 w-7 animate-spin"
            style={{ color: "var(--adm-accent)" }}
            aria-hidden="true"
          />
          <p
            className="text-[13px] font-medium m-0"
            style={{ color: "var(--adm-text-secondary)" }}
          >
            Loading workspace…
          </p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  // Resolve desktop/tablet sidebar rail state cleanly:
  // "collapsed" -> 72px rail, "expanded" -> 248px (or rail below 1024px so content stays roomy),
  // "auto" -> 72px rail at 768–1279px, 248px at >=1280px.
  const isSidebarCollapsed =
    preferences.sidebarMode === "collapsed"
      ? true
      : preferences.sidebarMode === "auto"
        ? viewportWidth < 1280
        : viewportWidth < 1024;

  const handleDrawerOpenChange = (open: boolean) => {
    setMobileDrawerOpen(open);
    if (!open) {
      requestAnimationFrame(() => {
        menuButtonRef.current?.focus();
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex h-full w-full overflow-hidden"
      style={{
        backgroundColor: "var(--adm-canvas)",
        color: "var(--adm-text)",
      }}
    >
      {/* Desktop / Tablet Persistent Sidebar (expanded 248px or collapsed 72px rail) */}
      <div className="hidden md:block shrink-0 h-full">
        <AdminSidebar
          collapsed={isSidebarCollapsed}
          onToggleCollapse={() => toggleSidebarCollapsed(isSidebarCollapsed)}
        />
      </div>

      {/* Mobile Overlay Drawer (< 768px) with focus trap, Escape dismiss, and focus restoration */}
      <Sheet open={mobileDrawerOpen} onOpenChange={handleDrawerOpenChange}>
        <SheetContent
          side="left"
          className="p-0 w-[268px] max-w-[85vw] border-r z-50"
          style={{
            backgroundColor: "var(--adm-surface)",
            borderColor: "var(--adm-border)",
          }}
        >
          <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
          <AdminSidebar
            collapsed={false}
            onItemClick={() => handleDrawerOpenChange(false)}
            className="w-full border-r-0"
          />
        </SheetContent>
      </Sheet>

      {/* Single Page Scroll Area beside Sidebar */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        <AdminNavbar
          onMobileMenuToggle={() => setMobileDrawerOpen(true)}
          onOpenCommandPalette={() => setCommandOpen(true)}
          menuButtonRef={menuButtonRef}
        />

        <div
          id="admin-main"
          role="region"
          aria-label="Workspace content"
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 md:px-6 md:py-6 lg:px-8 lg:py-7"
          style={{ backgroundColor: "var(--adm-canvas)" }}
        >
          <div
            className="mx-auto w-full min-w-0 pb-10"
            style={{ maxWidth: "var(--adm-container-max)" }}
          >
            {children}
          </div>
        </div>
      </div>

      <AdminCommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}

// Backwards-compatible named export used across existing routes
export const AdminLayout = AdminShell;

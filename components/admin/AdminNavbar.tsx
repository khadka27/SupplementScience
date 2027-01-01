"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  Moon,
  Palette,
  Plus,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ADMIN_CREATE_ACTIONS, getTopBarTrail } from "./AdminNavConfig";
import { useAdminPreferences } from "./AdminThemeProvider";

interface AdminNavbarProps {
  onMobileMenuToggle?: () => void;
  onOpenCommandPalette?: () => void;
  menuButtonRef?: React.RefObject<HTMLButtonElement | null>;
}

export function AdminNavbar({
  onMobileMenuToggle,
  onOpenCommandPalette,
  menuButtonRef,
}: AdminNavbarProps) {
  const pathname = usePathname() || "/admin";
  const { data: session } = useSession();
  const { resolvedDark, patchPreferences } = useAdminPreferences();
  const trail = getTopBarTrail(pathname);

  const toggleTheme = () => {
    patchPreferences({ theme: resolvedDark ? "light" : "dark" });
  };

  return (
    <header
      className="shrink-0 z-20 flex h-[60px] w-full items-center justify-between gap-2 border-b px-3 sm:px-6 select-none"
      style={{
        backgroundColor: "var(--adm-surface)",
        borderColor: "var(--adm-border)",
      }}
    >
      {/* Left: Mobile Menu Button + Compact Context Trail (no duplicate large H1) */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {onMobileMenuToggle && (
          <button
            ref={menuButtonRef}
            type="button"
            onClick={onMobileMenuToggle}
            className="md:hidden adm-btn adm-btn-outline adm-btn-sm px-2.5 gap-1.5"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Menu</span>
          </button>
        )}

        <div
          className="hidden sm:flex items-center gap-1.5 text-[13px] min-w-0 truncate"
          aria-label="Current location"
        >
          <span style={{ color: "var(--adm-text-secondary)" }}>
            {trail.section}
          </span>
          <ChevronRight
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: "var(--adm-text-secondary)", opacity: 0.6 }}
            aria-hidden="true"
          />
          <span
            className="font-semibold truncate"
            style={{ color: "var(--adm-text)" }}
          >
            {trail.page}
          </span>
        </div>
      </div>

      {/* Right: Command Palette, Quick Create, Theme Toggle, Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {onOpenCommandPalette && (
          <>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="hidden md:inline-flex items-center justify-between gap-3 min-w-[200px] h-9 px-3 rounded-[var(--adm-radius-ctrl)] border text-[13px] cursor-pointer transition-colors hover:bg-[var(--adm-hover)]"
              style={{
                backgroundColor: "var(--adm-subtle)",
                borderColor: "var(--adm-border)",
                color: "var(--adm-text-secondary)",
              }}
              aria-label="Open quick navigation (Ctrl+K)"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Jump to…</span>
              </span>
              <kbd
                className="px-1.5 py-0.5 text-[11px] font-mono rounded border"
                style={{
                  backgroundColor: "var(--adm-surface)",
                  borderColor: "var(--adm-border)",
                  color: "var(--adm-text-secondary)",
                }}
              >
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="md:hidden adm-btn adm-btn-outline adm-btn-icon"
              aria-label="Open quick navigation"
              title="Jump to (⌘K)"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Quick Create Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="adm-btn adm-btn-primary adm-btn-sm px-2.5 sm:px-3"
              aria-label="Create content"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Create</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-52 p-1.5 z-50"
            style={{
              backgroundColor: "var(--adm-surface)",
              borderColor: "var(--adm-border)",
              borderRadius: "var(--adm-radius-panel)",
              boxShadow: "var(--adm-overlay-shadow)",
              color: "var(--adm-text)",
            }}
          >
            <DropdownMenuLabel
              className="text-[11px] uppercase tracking-wider font-semibold px-2.5 py-1"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              New Record
            </DropdownMenuLabel>
            {ADMIN_CREATE_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <DropdownMenuItem
                  key={action.href}
                  asChild
                  className="cursor-pointer rounded-[var(--adm-radius-ctrl)]"
                >
                  <Link
                    href={action.href}
                    className="flex items-center gap-2.5 py-2 text-[13px] font-medium no-underline"
                  >
                    <Icon
                      className="h-4 w-4 shrink-0"
                      style={{ color: "var(--adm-accent)" }}
                      aria-hidden="true"
                    />
                    <span>{action.title}</span>
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Theme Quick Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="adm-btn adm-btn-outline adm-btn-icon"
          aria-label={
            resolvedDark ? "Switch to light mode" : "Switch to dark mode"
          }
          title={resolvedDark ? "Light mode" : "Dark mode"}
        >
          {resolvedDark ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {/* Profile Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center justify-center rounded-[var(--adm-radius-ctrl)] p-0.5 cursor-pointer hover:bg-[var(--adm-hover)]"
              aria-label="Account menu"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarFallback
                  className="text-xs font-bold rounded-lg"
                  style={{
                    backgroundColor: "var(--adm-accent-soft)",
                    color: "var(--adm-accent-soft-text)",
                  }}
                >
                  {(session?.user?.name || "A").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-56 p-1.5 z-50"
            style={{
              backgroundColor: "var(--adm-surface)",
              borderColor: "var(--adm-border)",
              borderRadius: "var(--adm-radius-panel)",
              boxShadow: "var(--adm-overlay-shadow)",
              color: "var(--adm-text)",
            }}
          >
            <div className="px-2.5 py-2">
              <p
                className="text-[13px] font-semibold truncate m-0"
                style={{ color: "var(--adm-text)" }}
              >
                {session?.user?.name || "Administrator"}
              </p>
              <p
                className="text-[12px] truncate m-0"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                {session?.user?.email || "editorial@supplementdecoded.com"}
              </p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              asChild
              className="cursor-pointer rounded-[var(--adm-radius-ctrl)]"
            >
              <Link
                href="/admin/settings?tab=appearance"
                className="flex items-center gap-2 py-2 text-[13px] font-medium no-underline"
              >
                <Palette className="h-4 w-4" aria-hidden="true" />
                <span>Appearance</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              asChild
              className="cursor-pointer rounded-[var(--adm-radius-ctrl)]"
            >
              <Link
                href="/admin/settings"
                className="flex items-center gap-2 py-2 text-[13px] font-medium no-underline"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
                <span>Settings</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              asChild
              className="cursor-pointer rounded-[var(--adm-radius-ctrl)]"
            >
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 py-2 text-[13px] font-medium no-underline"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>View Public Site</span>
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => signOut({ callbackUrl: "/admin/login" })}
              className="cursor-pointer rounded-[var(--adm-radius-ctrl)] py-2 text-[13px] font-medium"
              style={{ color: "var(--adm-danger-text)" }}
            >
              <LogOut className="h-4 w-4 mr-2" aria-hidden="true" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

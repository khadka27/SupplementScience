"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  ExternalLink,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ADMIN_NAV_GROUPS,
  ADMIN_SETTINGS_ITEM,
  isNavItemActive,
  type AdminNavItem,
} from "./AdminNavConfig";

interface AdminSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onItemClick?: () => void;
  className?: string;
}

function SidebarLink({
  item,
  active,
  collapsed,
  onClick,
}: {
  item: AdminNavItem;
  active: boolean;
  collapsed: boolean;
  onClick?: () => void;
}) {
  const Icon = item.icon;
  const linkEl = (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center rounded-[var(--adm-radius-ctrl)] font-medium transition-colors no-underline",
        collapsed
          ? "h-10 w-10 mx-auto justify-center"
          : "min-h-[38px] px-2.5 py-2 gap-2.5",
      )}
      style={{
        backgroundColor: active ? "var(--adm-selected)" : "transparent",
        color: active ? "var(--adm-accent)" : "var(--adm-text-secondary)",
        fontSize: "calc(13.5px * var(--adm-scale))",
      }}
    >
      {active && !collapsed && (
        <span
          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full"
          style={{ backgroundColor: "var(--adm-accent)" }}
          aria-hidden="true"
        />
      )}
      <Icon
        className="h-[18px] w-[18px] shrink-0"
        strokeWidth={active ? 2.1 : 1.75}
        aria-hidden="true"
      />
      {!collapsed && (
        <span
          className={cn("truncate", active ? "font-semibold" : "font-medium")}
          style={{ color: active ? "var(--adm-text)" : "inherit" }}
        >
          {item.title}
        </span>
      )}
      {collapsed && <span className="sr-only">{item.title}</span>}
    </Link>
  );

  if (!collapsed) return linkEl;

  return (
    <Tooltip delayDuration={120}>
      <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
      <TooltipContent
        side="right"
        sideOffset={8}
        style={{
          backgroundColor: "var(--adm-surface)",
          color: "var(--adm-text)",
          border: "1px solid var(--adm-border)",
          boxShadow: "var(--adm-overlay-shadow)",
        }}
      >
        {item.title}
      </TooltipContent>
    </Tooltip>
  );
}

export function AdminSidebar({
  collapsed = false,
  onToggleCollapse,
  onItemClick,
  className,
}: AdminSidebarProps) {
  const pathname = usePathname() || "/admin";
  const { data: session } = useSession();
  const settingsActive = isNavItemActive(pathname, ADMIN_SETTINGS_ITEM);

  return (
    <TooltipProvider>
      <aside
        aria-label="Admin navigation"
        className={cn(
          "flex h-full flex-col border-r select-none shrink-0 transition-[width] duration-200",
          collapsed ? "w-[72px]" : "w-[248px]",
          className,
        )}
        style={{
          backgroundColor: "var(--adm-surface)",
          borderColor: "var(--adm-border)",
        }}
      >
        {/* Top Brand Row */}
        <div
          className={cn(
            "flex h-[60px] shrink-0 items-center border-b px-2.5",
            collapsed ? "justify-center" : "justify-between gap-1.5",
          )}
          style={{ borderColor: "var(--adm-border)" }}
        >
          <Link
            href="/admin"
            onClick={onItemClick}
            className="flex items-center gap-2 min-w-0 no-underline rounded-lg"
            aria-label="SupplementDecoded Editorial Workspace"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: "var(--adm-accent)",
                color: "var(--adm-on-accent)",
              }}
              aria-hidden="true"
            >
              <ShieldCheck className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <p
                  className="text-[13px] font-bold leading-tight m-0 whitespace-nowrap"
                  style={{ color: "var(--adm-text)" }}
                >
                  SupplementDecoded
                </p>
                <p
                  className="text-[11px] font-medium leading-tight truncate m-0"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  Editorial CMS
                </p>
              </div>
            )}
          </Link>

          {onToggleCollapse && !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="adm-btn adm-btn-ghost adm-btn-icon h-8 w-8 min-h-[32px] min-w-[32px]"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Expand button when collapsed */}
        {onToggleCollapse && collapsed && (
          <div className="flex justify-center pt-2.5 pb-1">
            <Tooltip delayDuration={120}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="adm-btn adm-btn-ghost adm-btn-icon h-9 w-9 min-h-[36px] min-w-[36px]"
                  aria-label="Expand sidebar"
                >
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                sideOffset={8}
                style={{
                  backgroundColor: "var(--adm-surface)",
                  color: "var(--adm-text)",
                  border: "1px solid var(--adm-border)",
                }}
              >
                Expand sidebar
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Middle Grouped Navigation */}
        <nav
          className={cn(
            "flex-1 overflow-y-auto py-3 space-y-5",
            collapsed ? "px-2" : "px-3",
          )}
          aria-label="Primary"
        >
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <div
                  className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.07em]"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  {group.label}
                </div>
              )}
              <ul className="space-y-0.5 m-0 p-0 list-none">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <SidebarLink
                      item={item}
                      active={isNavItemActive(pathname, item)}
                      collapsed={collapsed}
                      onClick={onItemClick}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom System, Live Site & Profile Footer */}
        <div
          className={cn(
            "shrink-0 border-t py-2.5 space-y-1.5",
            collapsed ? "px-2" : "px-3",
          )}
          style={{ borderColor: "var(--adm-border)" }}
        >
          <SidebarLink
            item={ADMIN_SETTINGS_ITEM}
            active={settingsActive}
            collapsed={collapsed}
            onClick={onItemClick}
          />

          {collapsed ? (
            <Tooltip delayDuration={120}>
              <TooltipTrigger asChild>
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 mx-auto items-center justify-center rounded-[var(--adm-radius-ctrl)] transition-colors hover:bg-[var(--adm-hover)]"
                  style={{ color: "var(--adm-text-secondary)" }}
                  aria-label="Open live site (new tab)"
                >
                  <ExternalLink className="h-[17px] w-[17px]" aria-hidden="true" />
                </a>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                sideOffset={8}
                style={{
                  backgroundColor: "var(--adm-surface)",
                  color: "var(--adm-text)",
                  border: "1px solid var(--adm-border)",
                }}
              >
                View Live Site
              </TooltipContent>
            </Tooltip>
          ) : (
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between min-h-[36px] px-2.5 py-1.5 rounded-[var(--adm-radius-ctrl)] text-[13px] font-medium transition-colors hover:bg-[var(--adm-hover)] no-underline"
              style={{ color: "var(--adm-text-secondary)" }}
            >
              <span>View Live Site</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          )}

          {/* Account row */}
          <div
            className={cn(
              "mt-2 pt-2 border-t flex items-center",
              collapsed ? "justify-center" : "justify-between gap-2 px-1",
            )}
            style={{ borderColor: "var(--adm-border)" }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Avatar className="h-8 w-8 shrink-0 rounded-lg">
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
              {!collapsed && (
                <div className="min-w-0">
                  <p
                    className="text-[12.5px] font-semibold leading-tight truncate m-0"
                    style={{ color: "var(--adm-text)" }}
                  >
                    {session?.user?.name || "Administrator"}
                  </p>
                  <p
                    className="text-[11px] leading-tight truncate m-0"
                    style={{ color: "var(--adm-text-secondary)" }}
                  >
                    {session?.user?.email || "Admin"}
                  </p>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/admin/login" })}
                className="adm-btn adm-btn-ghost adm-btn-icon h-8 w-8 min-h-[32px] min-w-[32px]"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}

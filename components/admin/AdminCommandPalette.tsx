"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  Laptop,
  Moon,
  Palette,
  PanelLeft,
  Sun,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  ADMIN_CREATE_ACTIONS,
  ADMIN_NAV_GROUPS,
  ADMIN_SETTINGS_ITEM,
} from "./AdminNavConfig";
import { useAdminPreferences } from "./AdminThemeProvider";

interface AdminCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function isInsideRichTextEditor(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(".ProseMirror") ||
      target.closest('[contenteditable="true"]'),
  );
}

export function AdminCommandPalette({
  open,
  onOpenChange,
}: AdminCommandPaletteProps) {
  const router = useRouter();
  const { patchPreferences, toggleSidebarCollapsed } = useAdminPreferences();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        // Never hijack Ctrl/Cmd+K when user is inserting links inside Tiptap editor
        if (isInsideRichTextEditor(e.target)) return;
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const navigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  const allNavItems = [
    ...ADMIN_NAV_GROUPS.flatMap((g) => g.items),
    ADMIN_SETTINGS_ITEM,
  ];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <div
        style={{
          backgroundColor: "var(--adm-surface)",
          color: "var(--adm-text)",
        }}
      >
        <CommandInput
          placeholder="Jump to an admin route or action…"
          className="text-[14px]"
        />
        <CommandList className="max-h-[380px]">
          <CommandEmpty>No matching admin routes or actions.</CommandEmpty>

          <CommandGroup heading="Navigate">
            {allNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.href}
                  value={`${item.title} ${item.section} ${(item.keywords || []).join(" ")}`}
                  onSelect={() => navigate(item.href)}
                  className="cursor-pointer gap-2.5 py-2.5"
                >
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{ color: "var(--adm-accent)" }}
                    aria-hidden="true"
                  />
                  <span className="flex-1 font-medium">{item.title}</span>
                  <span
                    className="text-[12px]"
                    style={{ color: "var(--adm-text-secondary)" }}
                  >
                    {item.section}
                  </span>
                </CommandItem>
              );
            })}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Create Content">
            {ADMIN_CREATE_ACTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.href}
                  value={`${item.title} ${(item.keywords || []).join(" ")}`}
                  onSelect={() => navigate(item.href)}
                  className="cursor-pointer gap-2.5 py-2.5"
                >
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{ color: "var(--adm-accent)" }}
                    aria-hidden="true"
                  />
                  <span className="font-medium">{item.title}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Workspace Preferences">
            <CommandItem
              value="Appearance customizer theme accent density"
              onSelect={() => navigate("/admin/settings?tab=appearance")}
              className="cursor-pointer gap-2.5 py-2.5"
            >
              <Palette
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--adm-accent)" }}
                aria-hidden="true"
              />
              <span>Open Appearance &amp; Customization</span>
            </CommandItem>
            <CommandItem
              value="Switch theme light mode"
              onSelect={() => {
                patchPreferences({ theme: "light" });
                onOpenChange(false);
              }}
              className="cursor-pointer gap-2.5 py-2.5"
            >
              <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Theme: Light</span>
            </CommandItem>
            <CommandItem
              value="Switch theme dark mode"
              onSelect={() => {
                patchPreferences({ theme: "dark" });
                onOpenChange(false);
              }}
              className="cursor-pointer gap-2.5 py-2.5"
            >
              <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Theme: Dark</span>
            </CommandItem>
            <CommandItem
              value="Switch theme system default"
              onSelect={() => {
                patchPreferences({ theme: "system" });
                onOpenChange(false);
              }}
              className="cursor-pointer gap-2.5 py-2.5"
            >
              <Laptop className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Theme: System</span>
            </CommandItem>
            <CommandItem
              value="Toggle sidebar collapse expand rail"
              onSelect={() => {
                toggleSidebarCollapsed();
                onOpenChange(false);
              }}
              className="cursor-pointer gap-2.5 py-2.5"
            >
              <PanelLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Toggle Sidebar Rail</span>
            </CommandItem>
            <CommandItem
              value="Open public live website"
              onSelect={() => {
                onOpenChange(false);
                window.open("/", "_blank", "noopener,noreferrer");
              }}
              className="cursor-pointer gap-2.5 py-2.5"
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open Live Public Site</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </div>
    </CommandDialog>
  );
}

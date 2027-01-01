"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, List } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TOCItem } from "@/components/blog/TableOfContents";

interface TocSection {
  id: string;
  text: string;
  children: TOCItem[];
}

interface IngredientTocProps {
  headings: TOCItem[];
  variant: "sidebar" | "mobile";
}

function buildHierarchy(headings: TOCItem[]): TocSection[] {
  const sections: TocSection[] = [];
  for (const h of headings) {
    if (h.level === 2 || sections.length === 0) {
      sections.push({ id: h.id, text: h.text, children: [] });
    } else {
      sections[sections.length - 1].children.push(h);
    }
  }
  return sections;
}

export function IngredientToc({ headings, variant }: IngredientTocProps) {
  const sections = useMemo(() => buildHierarchy(headings), [headings]);
  const [activeId, setActiveId] = useState<string>(sections[0]?.id || "");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [manuallyCollapsed, setManuallyCollapsed] = useState<Record<string, boolean>>({});
  const [mobileOpen, setMobileOpen] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const manualScrollPauseRef = useRef<number>(0);

  // Determine which top-level section is active (either directly or via a child)
  const activeTopIndex = useMemo(() => {
    const idx = sections.findIndex(
      (s) => s.id === activeId || s.children.some((c) => c.id === activeId),
    );
    return idx >= 0 ? idx : 0;
  }, [sections, activeId]);

  const activeSectionId = sections[activeTopIndex]?.id;

  // Auto-open active branch on entry unless user explicitly collapsed it
  useEffect(() => {
    if (!activeSectionId) return;
    setOpenGroups((prev) => {
      if (manuallyCollapsed[activeSectionId]) return prev;
      if (prev[activeSectionId]) return prev;
      return { ...prev, [activeSectionId]: true };
    });
  }, [activeSectionId, manuallyCollapsed]);

  // Observe article headings with a single IntersectionObserver
  useEffect(() => {
    if (sections.length === 0) return;
    const article = document.querySelector("article .prose, article .sd-prose");
    if (!article) return;

    const allIds = sections.flatMap((s) => [s.id, ...s.children.map((c) => c.id)]);
    const elements = allIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const nextId = visible[0].target.id;
          setActiveId((prev) => (prev === nextId ? prev : nextId));
        }
      },
      { rootMargin: "-96px 0px -65% 0%", threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));

    // Handle initial hash on load / refresh / back-forward (including #refN inside Sources)
    const syncHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash) return;
      if (allIds.includes(hash)) {
        setActiveId(hash);
        return;
      }
      if (/^ref\d+$/i.test(hash)) {
        const sourcesSec = sections.find((s) => /^(sources|references)$/i.test(s.text));
        if (sourcesSec) {
          setActiveId(sourcesSec.id);
        }
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);

    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", syncHash);
    };
  }, [sections]);

  // Keep active link in view inside the TOC list without scrolling the document
  useEffect(() => {
    if (Date.now() < manualScrollPauseRef.current) return;
    const container = listRef.current;
    if (!container || !activeId) return;
    const activeEl = container.querySelector<HTMLElement>(
      `[data-toc-id="${CSS.escape(activeId)}"]`,
    );
    if (!activeEl) return;

    const cTop = container.scrollTop;
    const cBottom = cTop + container.clientHeight;
    const elTop = activeEl.offsetTop;
    const elBottom = elTop + activeEl.offsetHeight;

    if (elTop < cTop + 8) {
      container.scrollTop = Math.max(0, elTop - 8);
    } else if (elBottom > cBottom - 8) {
      container.scrollTop = elBottom - container.clientHeight + 8;
    }
  }, [activeId]);

  // Escape closes mobile disclosure and restores focus to trigger
  useEffect(() => {
    if (variant !== "mobile" || !mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [variant, mobileOpen]);

  if (sections.length === 0) return null;

  const showCounterAndTrack = sections.length > 1;
  const progressPct = ((activeTopIndex + 1) / sections.length) * 100;

  const toggleGroup = (sectionId: string) => {
    setOpenGroups((prev) => {
      const nextOpen = !prev[sectionId];
      setManuallyCollapsed((mc) => ({ ...mc, [sectionId]: !nextOpen }));
      return { ...prev, [sectionId]: nextOpen };
    });
  };

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string,
  ) => {
    e.preventDefault();
    const target = document.getElementById(targetId);
    if (!target) return;

    setActiveId(targetId);
    if (variant === "mobile") {
      setMobileOpen(false);
    }

    requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      if (window.history && window.location.hash !== `#${targetId}`) {
        window.history.pushState(null, "", `#${targetId}`);
      }
      if (variant === "mobile") {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    });
  };

  const navContent = (
    <div
      ref={listRef}
      onWheel={() => {
        manualScrollPauseRef.current = Date.now() + 2000;
      }}
      onTouchStart={() => {
        manualScrollPauseRef.current = Date.now() + 2000;
      }}
      className={cn(
        "overflow-y-auto overflow-x-hidden min-h-0 pr-1 scrollbar-thin scrollbar-thumb-[#30483E]/30 scrollbar-track-transparent",
        variant === "mobile" ? "max-h-[55dvh] mt-2" : "flex-1",
      )}
    >
      <nav aria-label="On this page">
        <ol className="space-y-0.5">
          {sections.map((section, idx) => {
            const isExactActive = activeId === section.id;
            const hasActiveChild = section.children.some((c) => c.id === activeId);
            const isOpen = Boolean(openGroups[section.id]);
            const hasChildren = section.children.length > 0;
            const subId = `toc-sub-${variant}-${section.id}`;

            return (
              <li key={section.id}>
                <div className="flex items-stretch gap-1">
                  <a
                    href={`#${section.id}`}
                    data-toc-id={section.id}
                    aria-current={isExactActive ? "location" : undefined}
                    onClick={(e) => handleLinkClick(e, section.id)}
                    className={cn(
                      "relative flex-1 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-3 py-2.5 min-h-[44px] rounded-[11px] text-[15px] leading-[1.42] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#106249] dark:focus-visible:ring-[#8FE8BE] focus-visible:ring-offset-1",
                      isExactActive
                        ? "bg-[#E5F4EB] dark:bg-[#1D4133] text-[#142F27] dark:text-[#F0F8F3] font-semibold before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-[#106249] dark:before:bg-[#8FE8BE]"
                        : hasActiveChild
                          ? "text-[#142F27] dark:text-[#F0F8F3] font-semibold hover:bg-[#E5F4EB]/50 dark:hover:bg-[#1D4133]/40"
                          : "text-[#324B42] dark:text-[#D5E4DD] font-medium hover:bg-[#E5F4EB]/50 dark:hover:bg-[#1D4133]/40",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "tabular-nums text-xs pt-[3px] select-none",
                        isExactActive
                          ? "text-[#106249] dark:text-[#8FE8BE] font-semibold"
                          : "text-[#52685F] dark:text-[#B0C5BB]",
                      )}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="break-words">{section.text}</span>
                  </a>

                  {hasChildren && (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={subId}
                      aria-label={`${isOpen ? "Collapse" : "Expand"} ${section.text} subsections`}
                      onClick={() => toggleGroup(section.id)}
                      className="shrink-0 w-9 min-h-[44px] flex items-center justify-center rounded-[11px] text-[#52685F] dark:text-[#B0C5BB] hover:bg-[#E5F4EB]/60 dark:hover:bg-[#1D4133]/50 hover:text-[#142F27] dark:hover:text-[#F0F8F3] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#106249] dark:focus-visible:ring-[#8FE8BE] cursor-pointer"
                    >
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 transition-transform duration-150 motion-reduce:transition-none",
                          isOpen && "rotate-180",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>

                {hasChildren && isOpen && (
                  <ul
                    id={subId}
                    className="ml-4 pl-3 mt-0.5 mb-1 border-l border-[#DCE5DC] dark:border-[#30483E] space-y-0.5"
                  >
                    {section.children.map((child) => {
                      const isChildActive = activeId === child.id;
                      return (
                        <li key={child.id}>
                          <a
                            href={`#${child.id}`}
                            data-toc-id={child.id}
                            aria-current={isChildActive ? "location" : undefined}
                            onClick={(e) => handleLinkClick(e, child.id)}
                            className={cn(
                              "relative block px-3 py-2 min-h-[44px] flex items-center rounded-[11px] text-[14px] leading-[1.42] transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#106249] dark:focus-visible:ring-[#8FE8BE] focus-visible:ring-offset-1",
                              isChildActive
                                ? "bg-[#E5F4EB] dark:bg-[#1D4133] text-[#142F27] dark:text-[#F0F8F3] font-semibold before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-[#106249] dark:before:bg-[#8FE8BE]"
                                : "text-[#52685F] dark:text-[#B0C5BB] font-normal hover:bg-[#E5F4EB]/50 dark:hover:bg-[#1D4133]/40 hover:text-[#142F27] dark:hover:text-[#F0F8F3]",
                            )}
                          >
                            <span className="break-words">{child.text}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );

  if (variant === "mobile") {
    return (
      <div className="xl:hidden mb-6 sm:mb-8 rounded-[20px] border border-[#DCE5DC] dark:border-[#30483E] bg-[#FFFFFC] dark:bg-[#14231E] p-3 shadow-[0_2px_12px_rgba(16,98,73,0.04)]">
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((o) => !o)}
          className="w-full flex items-center justify-between gap-3 min-h-[44px] px-1 py-0.5 text-left rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#106249] dark:focus-visible:ring-[#8FE8BE] cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-[34px] h-[34px] rounded-[10px] bg-[#E5F4EB] dark:bg-[#1D4133] text-[#106249] dark:text-[#8FE8BE] flex items-center justify-center shrink-0">
              <List className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <span className="text-[17px] font-semibold text-[#142F27] dark:text-[#F0F8F3] truncate">
              On this page
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {showCounterAndTrack && (
              <span className="hidden min-[360px]:inline text-xs font-medium tabular-nums text-[#52685F] dark:text-[#B0C5BB]">
                {activeTopIndex + 1} of {sections.length}
              </span>
            )}
            <ChevronDown
              className={cn(
                "w-4 h-4 text-[#52685F] dark:text-[#B0C5BB] transition-transform duration-150 motion-reduce:transition-none",
                mobileOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </div>
        </button>

        {showCounterAndTrack && (
          <div
            aria-hidden="true"
            className="mt-2.5 h-[3px] w-full rounded-full bg-[#DCE5DC]/70 dark:bg-[#30483E]/70 overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[#106249] dark:bg-[#8FE8BE] transition-[width] duration-150 motion-reduce:transition-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {mobileOpen && navContent}
      </div>
    );
  }

  return (
    <div className="sticky top-24">
      <div className="rounded-[20px] border border-[#DCE5DC] dark:border-[#30483E] bg-[#FFFFFC] dark:bg-[#14231E] p-3 shadow-[0_2px_12px_rgba(16,98,73,0.04)] max-h-[calc(100dvh-7rem)] flex flex-col">
        <div className="flex items-center justify-between gap-2 px-1 py-1 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-[34px] h-[34px] rounded-[10px] bg-[#E5F4EB] dark:bg-[#1D4133] text-[#106249] dark:text-[#8FE8BE] flex items-center justify-center shrink-0">
              <List className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <span className="text-[17px] font-semibold text-[#142F27] dark:text-[#F0F8F3]">
              On this page
            </span>
          </div>
          {showCounterAndTrack && (
            <span className="text-xs font-medium tabular-nums text-[#52685F] dark:text-[#B0C5BB] shrink-0">
              {activeTopIndex + 1} of {sections.length}
            </span>
          )}
        </div>

        {showCounterAndTrack && (
          <div
            aria-hidden="true"
            className="mt-2.5 mb-2 h-[3px] w-full rounded-full bg-[#DCE5DC]/70 dark:bg-[#30483E]/70 overflow-hidden shrink-0"
          >
            <div
              className="h-full rounded-full bg-[#106249] dark:bg-[#8FE8BE] transition-[width] duration-150 motion-reduce:transition-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {navContent}
      </div>
    </div>
  );
}

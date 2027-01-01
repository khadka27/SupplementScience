"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown, Search, X } from "lucide-react";
import {
  type CategoryDirectoryItem,
  type CategorySortOption,
  filterAndSortCategories,
  formatGuideCount,
  formatTopicCount,
} from "@/lib/category-directory";
import { CategoryTopicIcon } from "./CategoryIcons";

interface CategoryDirectoryClientProps {
  initialCategories: CategoryDirectoryItem[];
}

export function CategoryDirectoryClient({
  initialCategories,
}: CategoryDirectoryClientProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<CategorySortOption>("name-asc");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const idPrefix = useId();

  const searchInputId = `${idPrefix}-search`;
  const sortSelectId = `${idPrefix}-sort`;

  const trimmedQuery = query.trim();
  const isFiltered = trimmedQuery.length > 0;

  const visibleCategories = useMemo(
    () => filterAndSortCategories(initialCategories, query, sort),
    [initialCategories, query, sort],
  );

  const handleClearSearch = () => {
    setQuery("");
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  };

  const totalCount = initialCategories.length;
  const resultLabel = formatTopicCount(
    visibleCategories.length,
    totalCount,
    isFiltered,
  );

  return (
    <div>
      {/* Search, Sort & Live Result Count Toolbar */}
      <div
        className="sd-cat-toolbar"
        role="search"
        aria-label="Filter health topics"
      >
        {/* Search Input */}
        <div className="sd-cat-search-wrap">
          <label htmlFor={searchInputId} className="sr-only">
            Search topics
          </label>
          <Search
            className="sd-cat-search-icon"
            aria-hidden="true"
            strokeWidth={1.85}
          />
          <input
            ref={searchInputRef}
            id={searchInputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics…"
            autoComplete="off"
            spellCheck={false}
            className="sd-cat-search-input"
          />
          {isFiltered && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="sd-cat-clear-btn"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Sort Select + Dynamic Result Count */}
        <div className="sd-cat-controls-meta">
          <div className="sd-cat-sort-wrap">
            <label htmlFor={sortSelectId} className="sd-cat-sort-label">
              Sort
            </label>
            <div className="sd-cat-select-shell">
              <select
                id={sortSelectId}
                value={sort}
                onChange={(e) => setSort(e.target.value as CategorySortOption)}
                className="sd-cat-select"
              >
                <option value="name-asc">Name A–Z</option>
                <option value="name-desc">Name Z–A</option>
                <option value="most-guides">Most guides</option>
              </select>
              <ChevronDown
                className="sd-cat-select-chevron"
                aria-hidden="true"
                strokeWidth={2}
              />
            </div>
          </div>

          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sd-cat-count"
          >
            {resultLabel}
          </p>
        </div>
      </div>

      {/* Directory Grid or Empty State */}
      {totalCount === 0 ? (
        <div className="sd-cat-empty">
          <BookOpen className="sd-cat-empty-icon" aria-hidden="true" />
          <h2 className="sd-cat-empty-title">No health topics available yet</h2>
          <p className="sd-cat-empty-desc">
            Published supplement topic directories will appear here once added.
          </p>
        </div>
      ) : visibleCategories.length === 0 ? (
        <div className="sd-cat-empty">
          <Search className="sd-cat-empty-icon" aria-hidden="true" />
          <h2 className="sd-cat-empty-title">
            No topics match &ldquo;{trimmedQuery}&rdquo;
          </h2>
          <p className="sd-cat-empty-desc">
            Try another keyword such as arthritis, calcium, heart, or sleep.
          </p>
          <button
            type="button"
            onClick={handleClearSearch}
            className="sd-cat-empty-btn"
          >
            Clear search
          </button>
        </div>
      ) : (
        <ul className="sd-cat-grid" role="list">
          {visibleCategories.map((category) => {
            const titleId = `${idPrefix}-title-${category.slug}`;
            const countId =
              category.guideCount !== null
                ? `${idPrefix}-count-${category.slug}`
                : undefined;
            const descId = category.description
              ? `${idPrefix}-desc-${category.slug}`
              : undefined;
            const labelledBy = countId ? `${titleId} ${countId}` : titleId;

            return (
              <li key={category.id} className="sd-cat-item">
                <Link
                  href={category.href}
                  className="sd-cat-card"
                  aria-labelledby={labelledBy}
                  aria-describedby={descId}
                  data-has-desc={category.description ? "true" : "false"}
                >
                  <span
                    className={`sd-cat-art sd-tone-${category.tone}`}
                    aria-hidden="true"
                  >
                    <CategoryTopicIcon
                      iconKey={category.iconKey}
                      className="sd-cat-svg"
                    />
                  </span>

                  <h2 id={titleId} className="sd-cat-title">
                    {category.name}
                  </h2>

                  <span className="sd-cat-arrow" aria-hidden="true">
                    <ArrowRight className="sd-cat-arrow-svg" strokeWidth={2} />
                  </span>

                  {category.description && (
                    <p id={descId} className="sd-cat-desc">
                      {category.description}
                    </p>
                  )}

                  {category.guideCount !== null && (
                    <div className="sd-cat-meta">
                      <BookOpen
                        className="sd-cat-meta-icon"
                        aria-hidden="true"
                        strokeWidth={1.85}
                      />
                      <span id={countId} className="sd-cat-meta-text">
                        {formatGuideCount(category.guideCount)}
                      </span>
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

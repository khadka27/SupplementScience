"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  FlaskConical,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminShell } from "@/components/admin/AdminLayout";
import { useAdminPreferences } from "@/components/admin/AdminThemeProvider";
import {
  AdminBadge,
  AdminButton,
  AdminEmptyState,
  AdminKpiCard,
  AdminPageHeader,
  AdminPanel,
  AdminSkeletonRows,
} from "@/components/admin/ui/AdminPrimitives";
import type { DashboardWidgetId } from "@/lib/admin-preferences";

type RangeOption = "7d" | "30d" | "90d" | "all";

interface DashboardPost {
  id: string;
  title: string;
  slug: string;
  postType: string;
  status: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
  author: { id: string; name: string; slug?: string } | null;
  category: { id: string; name: string; slug?: string } | null;
}

interface DashboardResponse {
  range: RangeOption;
  stats: {
    totalPosts: number;
    publishedPosts: number;
    draftPosts: number;
    scheduledPosts: number;
    totalCategories: number;
    totalTags: number;
    totalAuthors: number;
    totalSubscribers: number;
    guideCount: number;
    blogCount: number;
    reviewCount: number;
    ingredientCount: number;
  };
  comparisons: {
    published: { current: number; previous: number } | null;
    subscribers: { current: number; previous: number } | null;
  };
  publishingTrend: Array<{
    key: string;
    label: string;
    published: number;
    updated: number;
  }>;
  categoryBreakdown: Array<{
    id: string;
    name: string;
    slug: string;
    count: number;
  }>;
  recentPosts: DashboardPost[];
  popularPosts: DashboardPost[];
  draftQueue: DashboardPost[];
  recentSubscribers: Array<{
    id: string;
    email: string;
    isActive: boolean;
    subscribedAt: string;
  }>;
}

function getEditHref(post: DashboardPost): string {
  const type = (post.postType || "blog").toLowerCase();
  if (type === "guide") return `/admin/guides/${post.slug}`;
  if (type === "ingredient") return `/admin/ingredients/${post.slug}`;
  if (type === "review") return `/admin/reviews/${post.slug}`;
  return `/admin/blog/${post.slug}`;
}

function formatComparison(
  comp: { current: number; previous: number } | null,
  range: RangeOption,
): { label: string; variant: "success" | "warning" | "neutral" } | undefined {
  if (!comp || range === "all") return undefined;
  const { current, previous } = comp;
  if (previous === 0) {
    if (current === 0) return { label: "0 in period", variant: "neutral" };
    return { label: `+${current} new (0 prior)`, variant: "success" };
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct > 0) return { label: `+${pct}% vs prior`, variant: "success" };
  if (pct < 0) return { label: `${pct}% vs prior`, variant: "warning" };
  return { label: "0% vs prior", variant: "neutral" };
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AdminDashboardPage() {
  const { preferences } = useAdminPreferences();
  const [range, setRange] = useState<RangeOption>("30d");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (selectedRange: RangeOption, background = false) => {
      try {
        if (background) setRefreshing(true);
        else setLoading(true);
        setError(null);
        const res = await fetch(
          `/api/admin/dashboard?range=${encodeURIComponent(selectedRange)}`,
        );
        if (!res.ok) {
          throw new Error(`Request failed (${res.status})`);
        }
        const json: DashboardResponse = await res.json();
        setData(json);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard metrics.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadDashboard(range, Boolean(data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range]);

  const visibleWidgetIds: DashboardWidgetId[] = preferences.dashboardWidgets
    .filter((w) => w.visible)
    .map((w) => w.id);

  const stats = data?.stats;
  const pubComp = formatComparison(data?.comparisons?.published ?? null, range);
  const subComp = formatComparison(
    data?.comparisons?.subscribers ?? null,
    range,
  );

  const hasTrendActivity = Boolean(
    data?.publishingTrend?.some((p) => p.published > 0 || p.updated > 0),
  );
  const hasCategoryCounts = Boolean(
    data?.categoryBreakdown?.some((c) => c.count > 0),
  );

  const renderWidget = (id: DashboardWidgetId) => {
    if (!data || !stats) return null;

    switch (id) {
      case "kpis":
        return (
          <div
            key="kpis"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
            style={{ gap: "var(--adm-section-gap)" }}
          >
            <AdminKpiCard
              label="Published Content"
              value={stats.publishedPosts}
              delta={pubComp?.label}
              deltaVariant={pubComp?.variant}
              subtext={`${stats.totalPosts} total records across ${stats.totalCategories} categories`}
              href="/admin/blogs?status=published"
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
            <AdminKpiCard
              label="Drafts in Progress"
              value={stats.draftPosts}
              delta={stats.draftPosts > 0 ? "Needs review" : "All clear"}
              deltaVariant={stats.draftPosts > 0 ? "warning" : "success"}
              subtext={
                stats.scheduledPosts > 0
                  ? `${stats.scheduledPosts} scheduled ahead`
                  : "No scheduled posts queued"
              }
              href="/admin/blogs?status=draft"
              icon={<Clock className="h-4 w-4" />}
            />
            <AdminKpiCard
              label="Ingredient Monographs"
              value={stats.ingredientCount}
              subtext={`${stats.blogCount} articles · ${stats.guideCount} guides · ${stats.reviewCount} reviews`}
              href="/admin/ingredients"
              icon={<FlaskConical className="h-4 w-4" />}
            />
            <AdminKpiCard
              label="Newsletter Subscribers"
              value={stats.totalSubscribers}
              delta={subComp?.label}
              deltaVariant={subComp?.variant}
              subtext={`${stats.totalAuthors} authors · ${stats.totalTags} indexed tags`}
              href="/admin/subscribers"
              icon={<Mail className="h-4 w-4" />}
            />
          </div>
        );

      case "trend":
        return (
          <AdminPanel
            key="trend"
            title="Publishing & Editorial Activity"
            description={
              range === "all"
                ? "Monthly records updated and published across all time (count of records)"
                : `Records updated and published over the last ${range.replace("d", " days")}`
            }
          >
            {hasTrendActivity ? (
              <div>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={data.publishingTrend}
                      margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--adm-border)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 12, fill: "var(--adm-text-secondary)" }}
                        axisLine={{ stroke: "var(--adm-border)" }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "var(--adm-text-secondary)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--adm-surface)",
                          border: "1px solid var(--adm-border)",
                          borderRadius: "var(--adm-radius-ctrl)",
                          color: "var(--adm-text)",
                          fontSize: "13px",
                          boxShadow: "var(--adm-overlay-shadow)",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="published"
                        name="Published"
                        stroke="var(--adm-chart-1)"
                        strokeWidth={2.25}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="updated"
                        name="Updated"
                        stroke="var(--adm-chart-2)"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 2.5 }}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Accessible legend + keyboard-readable summary */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: "var(--adm-chart-1)" }}
                      />
                      <span style={{ color: "var(--adm-text-secondary)" }}>
                        Published (records)
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: "var(--adm-chart-2)" }}
                      />
                      <span style={{ color: "var(--adm-text-secondary)" }}>
                        Updated (records)
                      </span>
                    </span>
                  </div>
                  <details>
                    <summary
                      className="cursor-pointer font-medium hover:underline"
                      style={{ color: "var(--adm-accent)" }}
                    >
                      View data table
                    </summary>
                    <div className="mt-2 overflow-x-auto">
                      <table className="adm-table text-[12px]">
                        <thead>
                          <tr>
                            <th>Period</th>
                            <th className="adm-num-col">Published</th>
                            <th className="adm-num-col">Updated</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.publishingTrend
                            .filter((r) => r.published > 0 || r.updated > 0)
                            .map((r) => (
                              <tr key={r.key}>
                                <td>{r.label}</td>
                                <td className="adm-num-col">{r.published}</td>
                                <td className="adm-num-col">{r.updated}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center space-y-2">
                <p
                  className="text-[14px] font-medium m-0"
                  style={{ color: "var(--adm-text)" }}
                >
                  No publishing activity recorded in this window
                </p>
                <p
                  className="text-[13px] m-0"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  Switch to &ldquo;All time&rdquo; to inspect full historical
                  activity.
                </p>
                {range !== "all" && (
                  <AdminButton
                    variant="outline"
                    size="sm"
                    onClick={() => setRange("all")}
                    className="mt-2"
                  >
                    Show all time
                  </AdminButton>
                )}
              </div>
            )}
          </AdminPanel>
        );

      case "breakdown":
        return (
          <AdminPanel
            key="breakdown"
            title="Published Guides by Topic"
            description="Horizontal count of live articles per category"
            actions={
              <Link
                href="/admin/categories"
                className="text-[13px] font-semibold inline-flex items-center gap-1 hover:underline no-underline"
                style={{ color: "var(--adm-accent)" }}
              >
                <span>Categories</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          >
            {hasCategoryCounts ? (
              <div>
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.categoryBreakdown}
                      layout="vertical"
                      margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--adm-border)"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: "var(--adm-text-secondary)" }}
                        axisLine={{ stroke: "var(--adm-border)" }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={126}
                        tick={{ fontSize: 12, fill: "var(--adm-text)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--adm-surface)",
                          border: "1px solid var(--adm-border)",
                          borderRadius: "var(--adm-radius-ctrl)",
                          color: "var(--adm-text)",
                          fontSize: "13px",
                        }}
                      />
                      <Bar
                        dataKey="count"
                        name="Published guides"
                        fill="var(--adm-chart-1)"
                        radius={[0, 6, 6, 0]}
                        barSize={16}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <ul className="sr-only">
                  {data.categoryBreakdown.map((c) => (
                    <li key={c.id}>
                      {c.name}: {c.count} published guides
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p
                className="text-[13.5px] py-8 text-center m-0"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                No published categories with posts yet.
              </p>
            )}
          </AdminPanel>
        );

      case "queue": {
        const rows =
          data.draftQueue.length > 0
            ? data.draftQueue
            : data.recentPosts.slice(0, 6);
        const showingDrafts = data.draftQueue.length > 0;
        return (
          <AdminPanel
            key="queue"
            title={
              showingDrafts ? "Editorial Work Queue (Drafts)" : "Recently Updated Records"
            }
            description={
              showingDrafts
                ? "Unpublished drafts awaiting editorial completion"
                : "Latest modified monographs, guides, and reviews"
            }
            noPadding
            actions={
              <Link
                href={showingDrafts ? "/admin/blogs?status=draft" : "/admin/blogs"}
                className="text-[13px] font-semibold inline-flex items-center gap-1 hover:underline no-underline"
                style={{ color: "var(--adm-accent)" }}
              >
                <span>Open list</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          >
            {rows.length === 0 ? (
              <div className="p-6 text-center">
                <p
                  className="text-[14px] m-0"
                  style={{ color: "var(--adm-text-secondary)" }}
                >
                  No records yet. Create your first monograph or guide to start.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Status</th>
                      <th className="hidden sm:table-cell">Owner</th>
                      <th className="hidden md:table-cell adm-num-col">Updated</th>
                      <th className="adm-num-col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((post) => (
                      <tr key={post.id}>
                        <td className="max-w-[320px]">
                          <Link
                            href={`/admin/content/${post.slug}`}
                            className="font-semibold hover:underline block truncate no-underline"
                            style={{ color: "var(--adm-text)" }}
                          >
                            {post.title}
                          </Link>
                          <span
                            className="text-[12px] block truncate"
                            style={{ color: "var(--adm-text-secondary)" }}
                          >
                            {post.category?.name || "Uncategorized"} ·{" "}
                            {post.postType || "blog"}
                          </span>
                        </td>
                        <td>
                          <AdminBadge
                            variant={
                              post.status === "PUBLISHED" ? "success" : "warning"
                            }
                            dot
                          >
                            {post.status === "PUBLISHED" ? "Published" : "Draft"}
                          </AdminBadge>
                        </td>
                        <td
                          className="hidden sm:table-cell text-[13px]"
                          style={{ color: "var(--adm-text-secondary)" }}
                        >
                          {post.author?.name || "Editorial Team"}
                        </td>
                        <td
                          className="hidden md:table-cell adm-num-col text-[13px]"
                          style={{ color: "var(--adm-text-secondary)" }}
                        >
                          {formatShortDate(post.updatedAt)}
                        </td>
                        <td className="adm-num-col">
                          <Link
                            href={getEditHref(post)}
                            className="adm-btn adm-btn-outline adm-btn-sm no-underline"
                            aria-label={`Edit ${post.title}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminPanel>
        );
      }

      case "popular":
        return (
          <AdminPanel
            key="popular"
            title="Top Readership"
            description="Published articles ranked by recorded page views"
            noPadding
            actions={
              <Link
                href="/admin/blogs?status=published&sort=views"
                className="text-[13px] font-semibold inline-flex items-center gap-1 hover:underline no-underline"
                style={{ color: "var(--adm-accent)" }}
              >
                <span>All published</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          >
            {data.popularPosts.length === 0 ? (
              <p
                className="p-6 text-center text-[14px] m-0"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                No published articles available.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Article</th>
                      <th className="adm-num-col">Views</th>
                      <th className="adm-num-col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.popularPosts.map((post) => (
                      <tr key={post.id}>
                        <td className="max-w-[300px]">
                          <Link
                            href={`/admin/content/${post.slug}`}
                            className="font-semibold hover:underline block truncate no-underline"
                            style={{ color: "var(--adm-text)" }}
                          >
                            {post.title}
                          </Link>
                          <span
                            className="text-[12px] block truncate"
                            style={{ color: "var(--adm-text-secondary)" }}
                          >
                            {post.category?.name || "General"}
                          </span>
                        </td>
                        <td className="adm-num-col">
                          <span className="inline-flex items-center gap-1 text-[13px] font-medium">
                            <Eye
                              className="h-3.5 w-3.5"
                              style={{ color: "var(--adm-text-secondary)" }}
                              aria-hidden="true"
                            />
                            {post.viewCount.toLocaleString("en-US")}
                          </span>
                        </td>
                        <td className="adm-num-col">
                          <Link
                            href={getEditHref(post)}
                            className="adm-btn adm-btn-ghost adm-btn-sm no-underline"
                          >
                            Edit
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminPanel>
        );

      case "subscribers":
        return (
          <AdminPanel
            key="subscribers"
            title="Recent Subscribers"
            description="Latest confirmed newsletter audience records"
            actions={
              <Link
                href="/admin/subscribers"
                className="text-[13px] font-semibold inline-flex items-center gap-1 hover:underline no-underline"
                style={{ color: "var(--adm-accent)" }}
              >
                <span>Manage roster</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          >
            {data.recentSubscribers.length === 0 ? (
              <p
                className="text-[14px] m-0"
                style={{ color: "var(--adm-text-secondary)" }}
              >
                No newsletter subscribers recorded yet.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 m-0 p-0 list-none">
                {data.recentSubscribers.map((sub) => (
                  <li
                    key={sub.id}
                    className="adm-subtle-panel p-3 min-w-0 flex flex-col justify-between gap-1.5"
                  >
                    <p
                      className="text-[13px] font-semibold truncate m-0"
                      style={{ color: "var(--adm-text)" }}
                    >
                      {sub.email}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span
                        className="adm-num"
                        style={{ color: "var(--adm-text-secondary)" }}
                      >
                        {formatShortDate(sub.subscribedAt)}
                      </span>
                      <AdminBadge
                        variant={sub.isActive ? "success" : "neutral"}
                        dot
                      >
                        {sub.isActive ? "Active" : "Paused"}
                      </AdminBadge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </AdminPanel>
        );
    }
  };

  // Group trend + breakdown side-by-side when adjacent in the user's configured widget order
  const renderOrderedWidgets = () => {
    const nodes: React.ReactNode[] = [];
    for (let i = 0; i < visibleWidgetIds.length; i++) {
      const current = visibleWidgetIds[i];
      const next = visibleWidgetIds[i + 1];
      if (
        (current === "trend" && next === "breakdown") ||
        (current === "breakdown" && next === "trend")
      ) {
        nodes.push(
          <div
            key={`${current}-${next}`}
            className="grid grid-cols-1 lg:grid-cols-12 items-start"
            style={{ gap: "var(--adm-section-gap)" }}
          >
            <div
              className={
                current === "trend" ? "lg:col-span-7" : "lg:col-span-5"
              }
            >
              {renderWidget(current)}
            </div>
            <div
              className={next === "trend" ? "lg:col-span-7" : "lg:col-span-5"}
            >
              {renderWidget(next)}
            </div>
          </div>,
        );
        i++;
        continue;
      }
      nodes.push(renderWidget(current));
    }
    return nodes;
  };

  return (
    <AdminShell>
      <AdminPageHeader
        breadcrumbs={[{ label: "Overview" }, { label: "Dashboard" }]}
        title="Editorial Overview"
        description="Monitor live publications, drafts needing review, and topic coverage."
        secondaryActions={
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-1.5 rounded-[var(--adm-radius-ctrl)] border px-2.5 h-10"
              style={{
                backgroundColor: "var(--adm-surface)",
                borderColor: "var(--adm-input-border)",
              }}
            >
              <Calendar
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: "var(--adm-text-secondary)" }}
                aria-hidden="true"
              />
              <label htmlFor="dashboard-range" className="sr-only">
                Date range
              </label>
              <select
                id="dashboard-range"
                value={range}
                onChange={(e) => setRange(e.target.value as RangeOption)}
                className="bg-transparent text-[13px] font-medium focus:outline-none cursor-pointer"
                style={{ color: "var(--adm-text)" }}
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="all">All time</option>
              </select>
            </div>

            <AdminButton
              variant="outline"
              size="icon"
              onClick={() => loadDashboard(range, true)}
              loading={refreshing}
              aria-label="Refresh metrics"
              title="Refresh metrics"
            >
              {!refreshing && <RefreshCw className="h-4 w-4" aria-hidden="true" />}
            </AdminButton>

            <Link
              href="/admin/settings?tab=appearance#dashboard-widgets"
              className="adm-btn adm-btn-outline adm-btn-sm no-underline hidden sm:inline-flex"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Customize</span>
            </Link>
          </div>
        }
        primaryAction={
          <Link
            href="/admin/blog/new"
            className="adm-btn adm-btn-primary no-underline"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Article</span>
          </Link>
        }
      />

      {loading ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="adm-panel h-[132px] animate-pulse"
                style={{ backgroundColor: "var(--adm-surface)" }}
              />
            ))}
          </div>
          <AdminSkeletonRows rows={5} />
        </div>
      ) : error ? (
        <AdminEmptyState
          kind="error"
          title="Could not load dashboard metrics"
          description={error}
          action={
            <AdminButton onClick={() => loadDashboard(range, false)}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </AdminButton>
          }
        />
      ) : visibleWidgetIds.length === 0 ? (
        <AdminEmptyState
          kind="empty"
          icon={<FileText className="h-5 w-5" />}
          title="All dashboard widgets are hidden"
          description="Enable one or more dashboard sections in Appearance settings to restore your overview."
          action={
            <Link
              href="/admin/settings?tab=appearance#dashboard-widgets"
              className="adm-btn adm-btn-primary no-underline"
            >
              Customize Dashboard
            </Link>
          }
        />
      ) : (
        <div
          className="flex flex-col"
          style={{ gap: "var(--adm-section-gap)" }}
        >
          {renderOrderedWidgets()}
        </div>
      )}
    </AdminShell>
  );
}

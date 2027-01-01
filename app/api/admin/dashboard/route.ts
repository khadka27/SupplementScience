import { NextRequest, NextResponse } from "next/server";
import { authenticateApiRequest, unauthorizedResponse } from "@/lib/api-auth";
import prisma from "@/lib/prisma";

type DateRangeKey = "7d" | "30d" | "90d" | "all";

function parseRange(raw: string | null): DateRangeKey {
  if (raw === "7d" || raw === "30d" || raw === "90d" || raw === "all") {
    return raw;
  }
  return "30d";
}

function getDaysForRange(range: DateRangeKey): number | null {
  if (range === "7d") return 7;
  if (range === "30d") return 30;
  if (range === "90d") return 90;
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const authResult = await authenticateApiRequest(req);
    if (!authResult.authenticated) {
      return unauthorizedResponse(authResult.error);
    }

    const { searchParams } = new URL(req.url);
    const range = parseRange(searchParams.get("range"));
    const days = getDaysForRange(range);
    const now = new Date();

    const currentStart = days
      ? new Date(now.getTime() - days * 86400000)
      : null;
    const prevStart =
      days && currentStart
        ? new Date(currentStart.getTime() - days * 86400000)
        : null;

    const postListSelect = {
      id: true,
      title: true,
      slug: true,
      postType: true,
      status: true,
      viewCount: true,
      createdAt: true,
      updatedAt: true,
      publishedAt: true,
      scheduledFor: true,
      author: { select: { id: true, name: true, slug: true } },
      category: { select: { id: true, name: true, slug: true } },
    } as const;

    const [
      totalPosts,
      publishedPosts,
      draftPosts,
      scheduledPosts,
      totalCategories,
      totalTags,
      totalAuthors,
      totalSubscribers,
      guideCount,
      blogCount,
      reviewCount,
      ingredientCount,
      recentPosts,
      popularPosts,
      draftQueue,
      recentSubscribers,
      categoryRows,
      trendTimestamps,
      currentPeriodPublished,
      previousPeriodPublished,
      currentPeriodSubscribers,
      previousPeriodSubscribers,
    ] = await Promise.all([
      prisma.post.count(),
      prisma.post.count({ where: { status: "PUBLISHED" } }),
      prisma.post.count({ where: { status: "DRAFT" } }),
      prisma.post.count({
        where: { scheduledFor: { not: null, gt: now } },
      }),
      prisma.category.count(),
      prisma.tag.count(),
      prisma.author.count(),
      prisma.subscriber.count(),
      prisma.post.count({ where: { postType: "guide" } }),
      prisma.post.count({ where: { postType: "blog" } }),
      prisma.post.count({ where: { postType: "review" } }),
      prisma.post.count({ where: { postType: "ingredient" } }),
      prisma.post.findMany({
        take: 8,
        orderBy: { updatedAt: "desc" },
        select: postListSelect,
      }),
      prisma.post.findMany({
        take: 6,
        where: { status: "PUBLISHED" },
        orderBy: { viewCount: "desc" },
        select: postListSelect,
      }),
      prisma.post.findMany({
        take: 6,
        where: { status: "DRAFT" },
        orderBy: { updatedAt: "desc" },
        select: postListSelect,
      }),
      prisma.subscriber.findMany({
        take: 5,
        orderBy: { subscribedAt: "desc" },
      }),
      prisma.category.findMany({
        select: {
          id: true,
          name: true,
          slug: true,
          _count: { select: { posts: { where: { status: "PUBLISHED" } } } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.post.findMany({
        where: currentStart
          ? {
              OR: [
                { updatedAt: { gte: currentStart } },
                { createdAt: { gte: currentStart } },
                { publishedAt: { gte: currentStart } },
              ],
            }
          : undefined,
        select: {
          createdAt: true,
          updatedAt: true,
          publishedAt: true,
          status: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      currentStart
        ? prisma.post.count({
            where: {
              status: "PUBLISHED",
              publishedAt: { gte: currentStart },
            },
          })
        : Promise.resolve(null),
      currentStart && prevStart
        ? prisma.post.count({
            where: {
              status: "PUBLISHED",
              publishedAt: { gte: prevStart, lt: currentStart },
            },
          })
        : Promise.resolve(null),
      currentStart
        ? prisma.subscriber.count({
            where: { subscribedAt: { gte: currentStart } },
          })
        : Promise.resolve(null),
      currentStart && prevStart
        ? prisma.subscriber.count({
            where: { subscribedAt: { gte: prevStart, lt: currentStart } },
          })
        : Promise.resolve(null),
    ]);

    // Build real bucketed publishing/update trend series
    const buckets = new Map<
      string,
      { key: string; label: string; published: number; updated: number }
    >();

    const formatBucketKey = (d: Date, monthly: boolean) => {
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, "0");
      const day = String(d.getUTCDate()).padStart(2, "0");
      return monthly ? `${y}-${m}` : `${y}-${m}-${day}`;
    };

    const formatBucketLabel = (d: Date, monthly: boolean) =>
      monthly
        ? d.toLocaleDateString("en-US", { month: "short", year: "2-digit" })
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

    const useMonthly = range === "all";

    if (days) {
      const step = days === 90 ? 7 : days === 30 ? 3 : 1;
      for (let offset = days; offset >= 0; offset -= step) {
        const dt = new Date(now.getTime() - offset * 86400000);
        const key = formatBucketKey(dt, false);
        if (!buckets.has(key)) {
          buckets.set(key, {
            key,
            label: formatBucketLabel(dt, false),
            published: 0,
            updated: 0,
          });
        }
      }
    }

    const bucketKeys = Array.from(buckets.keys()).sort();

    const findNearestBucket = (dt: Date): string => {
      if (useMonthly || bucketKeys.length === 0) {
        const key = formatBucketKey(dt, true);
        if (!buckets.has(key)) {
          buckets.set(key, {
            key,
            label: formatBucketLabel(dt, true),
            published: 0,
            updated: 0,
          });
        }
        return key;
      }
      const targetKey = formatBucketKey(dt, false);
      let chosen = bucketKeys[0];
      for (const k of bucketKeys) {
        if (k <= targetKey) chosen = k;
        else break;
      }
      return chosen;
    };

    for (const row of trendTimestamps) {
      const updDate = new Date(row.updatedAt || row.createdAt);
      if (!currentStart || updDate >= currentStart) {
        const key = findNearestBucket(updDate);
        const b = buckets.get(key);
        if (b) b.updated += 1;
      }
      if (row.status === "PUBLISHED" && row.publishedAt) {
        const pubDate = new Date(row.publishedAt);
        if (!currentStart || pubDate >= currentStart) {
          const key = findNearestBucket(pubDate);
          const b = buckets.get(key);
          if (b) b.published += 1;
        }
      }
    }

    const publishingTrend = Array.from(buckets.values()).sort((a, b) =>
      a.key.localeCompare(b.key),
    );

    const categoryBreakdown = categoryRows
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        count: c._count.posts,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 8);

    return NextResponse.json({
      range,
      stats: {
        totalPosts,
        publishedPosts,
        draftPosts,
        scheduledPosts,
        totalCategories,
        totalTags,
        totalAuthors,
        totalSubscribers,
        guideCount,
        blogCount,
        reviewCount,
        ingredientCount,
      },
      comparisons: {
        published:
          currentPeriodPublished !== null
            ? {
                current: currentPeriodPublished,
                previous: previousPeriodPublished ?? 0,
              }
            : null,
        subscribers:
          currentPeriodSubscribers !== null
            ? {
                current: currentPeriodSubscribers,
                previous: previousPeriodSubscribers ?? 0,
              }
            : null,
      },
      publishingTrend,
      categoryBreakdown,
      recentPosts,
      popularPosts,
      draftQueue,
      recentSubscribers,
    });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard statistics" },
      { status: 500 },
    );
  }
}

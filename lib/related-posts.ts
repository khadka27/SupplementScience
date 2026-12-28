import prisma from "@/lib/prisma";

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "what", "when", "your",
  "are", "how", "why", "can", "does", "review", "guide", "supplement", "supplements",
  "warning", "fda", "recall", "safety", "health", "natural", "best", "after", "over",
]);

function extractKeywords(title?: string | null): string[] {
  if (!title) return [];
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}

export async function getRelatedPosts(
  currentPostId: string,
  categoryId?: string | null,
  postType?: string | null,
  limit: number = 6,
) {
  try {
    const currentPost = await prisma.post.findUnique({
      where: { id: currentPostId },
      select: {
        title: true,
        tags: { select: { tagId: true } },
      },
    });

    const currentTagIds = new Set(
      (currentPost?.tags || []).map((t) => t.tagId),
    );
    const currentKeywords = extractKeywords(currentPost?.title);

    const baseSelect = {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      featuredImageUrl: true,
      featuredImageAlt: true,
      postType: true,
      categoryId: true,
      publishedAt: true,
      readTimeMinutes: true,
      author: { select: { name: true, slug: true, avatarUrl: true } },
      category: { select: { name: true, slug: true, isHub: true } },
      tags: { select: { tagId: true } },
    };

    // Fetch a candidate pool of published posts (prioritizing same category or shared tags)
    const candidates = await prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        id: { not: currentPostId },
      },
      select: baseSelect,
      orderBy: { publishedAt: "desc" },
      take: 150,
    });

    // Score each candidate: same category first, then shared tags, then shared title/ingredient keywords
    const scored = candidates.map((post) => {
      let score = 0;
      if (categoryId && post.categoryId === categoryId) {
        score += 10;
      } else if (postType && post.postType === postType) {
        score += 4;
      }

      const sharedTags = (post.tags || []).filter((t) =>
        currentTagIds.has(t.tagId),
      ).length;
      score += sharedTags * 8;

      if (currentKeywords.length > 0) {
        const titleLower = (post.title || "").toLowerCase();
        const sharedKw = currentKeywords.filter((kw) =>
          titleLower.includes(kw),
        ).length;
        score += sharedKw * 5;
      }

      return { post, score };
    });

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const dateA = a.post.publishedAt ? new Date(a.post.publishedAt).getTime() : 0;
      const dateB = b.post.publishedAt ? new Date(b.post.publishedAt).getTime() : 0;
      return dateB - dateA;
    });

    return scored.slice(0, limit).map(({ post }) => post);
  } catch (error) {
    console.error("Error fetching related posts:", error);
    return [];
  }
}

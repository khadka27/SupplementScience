import prisma from "@/lib/prisma";

export async function getRelatedPosts(
  currentPostId: string,
  categoryId?: string | null,
  postType?: string | null,
  limit: number = 3,
) {
  try {
    const baseSelect = {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      featuredImageUrl: true,
      featuredImageAlt: true,
      postType: true,
      publishedAt: true,
      readTimeMinutes: true,
      author: { select: { name: true, slug: true, avatarUrl: true } },
      category: { select: { name: true, slug: true, isHub: true } },
    };

    const primaryMatches = await prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        id: { not: currentPostId },
        ...(categoryId
          ? { categoryId }
          : postType
            ? { postType }
            : {}),
      },
      select: baseSelect,
      orderBy: { publishedAt: "desc" },
      take: limit,
    });

    if (primaryMatches.length >= limit) {
      return primaryMatches;
    }

    const excludeIds = [currentPostId, ...primaryMatches.map((p) => p.id)];
    const fallbackMatches = await prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        id: { notIn: excludeIds },
      },
      select: baseSelect,
      orderBy: { publishedAt: "desc" },
      take: limit - primaryMatches.length,
    });

    return [...primaryMatches, ...fallbackMatches];
  } catch (error) {
    console.error("Error fetching related posts:", error);
    return [];
  }
}

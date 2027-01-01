import { notFound, redirect } from "next/navigation";
import { Metadata } from "next";
import prisma from "@/lib/prisma";
import BlogPostContent from "@/components/blog/BlogPostContent";
import {
  generateBlogPostSchema,
  generateBreadcrumbSchema,
  generateEditorialTeamSchema,
} from "@/lib/schema";
import { getRelatedPosts } from "@/lib/related-posts";
import { normalizeSlug } from "@/lib/utils";
import {
  processIngredientContent,
  usesEditorialArticleLayout,
} from "@/lib/ingredient-content";

export const dynamic = "force-dynamic";
export const revalidate = 10;

type Props = {
  params: Promise<{ slug: string; postSlug: string }>;
};

// Helper function to safely parse JSON fields
function parseJsonField(field: any): any {
  if (!field) return [];
  return typeof field === "string" ? JSON.parse(field) : field;
}

async function getData(categorySlug: string, postSlug: string) {
  const category = await prisma.category.findUnique({
    where: {
      slug: categorySlug,
    },
  });

  if (!category) {
    return null;
  }

  // Find the post within this hub category
  const post = await prisma.post.findFirst({
    where: {
      slug: postSlug,
      status: "PUBLISHED",
      categoryId: category.id,
    },
    include: {
      author: true,
      category: true,
      tags: { include: { tag: true } },
    },
  });

  if (post) {
    return {
      category,
      post: {
        ...post,
        // Parse JSON fields properly
        sources: parseJsonField(post.sources),
        faqs: parseJsonField(post.faqs),
        references: parseJsonField(post.references),
        // Extract tags
        tags: post.tags?.map((pt: any) => pt.tag).filter(Boolean) || [],
      },
    };
  }

  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const raw = await params;
  if (raw.slug.includes(".") || raw.postSlug.includes(".")) return { title: "Not Found" };
  const slug = normalizeSlug(raw.slug);
  const postSlug = normalizeSlug(raw.postSlug);
  const data = await getData(slug, postSlug);

  if (!data) return { title: "Not Found" };

  const baseUrl = ((process.env.NEXT_PUBLIC_BASE_URL &&
    process.env.NEXT_PUBLIC_BASE_URL.replace(
      /^https?:\/\/supplementdecoded\.com/i,
      "https://www.supplementdecoded.com",
    )) ||
    "https://www.supplementdecoded.com") as string;
  const { post } = data;

  const title = (post.metaTitle || post.title).replace(/\s*\|\s*SupplementDecoded$/i, "");
  const ogTitle = post.metaTitle || post.title;
  const ogDescription = post.metaDescription || post.excerpt || "";
  const canonicalUrl = `${baseUrl}/${slug}/${post.slug}`;
  const imageUrl = post.featuredImageUrl
    ? (post.featuredImageUrl.startsWith("http://") || post.featuredImageUrl.startsWith("https://")
        ? post.featuredImageUrl
        : `${baseUrl}${post.featuredImageUrl.startsWith("/") ? "" : "/"}${post.featuredImageUrl}`)
    : `${baseUrl}/og-default.jpg`;

  return {
    title,
    description: ogDescription,
    keywords: post.tags?.map((t: any) => t.name) || [],
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl,
      siteName: "SupplementDecoded",
      locale: "en_US",
      type: "article",
      publishedTime: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
      modifiedTime: post.updatedAt ? new Date(post.updatedAt).toISOString() : undefined,
      authors: post.author?.name ? [post.author.name] : undefined,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: post.featuredImageAlt || post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [imageUrl],
    },
  };
}

export async function generateStaticParams() {
  try {
    // Get all categories that have posts
    const categories = await prisma.category.findMany({
      where: {
        postCount: {
          gt: 0,
        },
      },
      select: {
        slug: true,
        id: true,
      },
    });

    // For each hub category, get all published posts
    const params: Array<{ slug: string; postSlug: string }> = [];

    for (const category of categories) {
      const posts = await prisma.post.findMany({
        where: {
          status: "PUBLISHED",
          categoryId: category.id,
        },
        select: { slug: true },
      });

      posts.forEach((post: { slug: string }) => {
        params.push({
          slug: category.slug,
          postSlug: post.slug,
        });
      });
    }

    return params;
  } catch {
    return [];
  }
}

export default async function CategorizedPostPage({ params }: Props) {
  const raw = await params;

  // Requests containing dots (e.g. non-existent static files) should 404 directly, not redirect
  if (raw.slug.includes(".") || raw.postSlug.includes(".")) {
    notFound();
  }

  const slug = normalizeSlug(raw.slug);
  const postSlug = normalizeSlug(raw.postSlug);

  // Redirect broken space-encoded URLs to canonical hyphenated form
  if (raw.slug !== slug || raw.postSlug !== postSlug) {
    redirect(`/${slug}/${postSlug}`);
  }

  const data = await getData(slug, postSlug);

  if (!data) notFound();

  if (data.post.postType === "guide") {
    redirect(`/guides/${data.post.slug}`);
  }

  const baseUrl = ((process.env.NEXT_PUBLIC_BASE_URL &&
    process.env.NEXT_PUBLIC_BASE_URL.replace(
      /^https?:\/\/supplementdecoded\.com/i,
      "https://www.supplementdecoded.com",
    )) ||
    "https://www.supplementdecoded.com") as string;
  const { category, post } = data;

  const editorialTeamSchema = generateEditorialTeamSchema(baseUrl);
  const blogPostSchema = generateBlogPostSchema(post as any, baseUrl);
  const categoryUrl = category.isHub
    ? `${baseUrl}/${category.slug}`
    : `${baseUrl}/category/${category.slug}`;
  const postUrl = `${baseUrl}/${slug}/${postSlug}`;

  const breadcrumbSchema = generateBreadcrumbSchema(
    [
      { name: "Home", url: `${baseUrl}/` },
      { name: category.name, url: categoryUrl },
      { name: post.title, url: postUrl },
    ],
    baseUrl,
  );

  const relatedPosts = await getRelatedPosts(post.id, post.categoryId, post.postType, 6);
  const useEditorial = usesEditorialArticleLayout(post);
  const processedIngredient = useEditorial
    ? processIngredientContent(post.content)
    : undefined;
  const renderedPost = useEditorial
    ? {
        ...post,
        content: "",
        factCheckedBy:
          post.factCheckedBy || "SupplementDecoded Research Editorial Team",
        reviewedBy:
          post.reviewedBy || "SupplementDecoded Research Editorial Team",
      }
    : post;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(editorialTeamSchema),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <BlogPostContent
        post={renderedPost as any}
        relatedPosts={relatedPosts as any}
        processedIngredient={processedIngredient}
        prevPost={null}
        nextPost={null}
      />
    </>
  );
}

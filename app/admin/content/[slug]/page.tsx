import { notFound, redirect } from "next/navigation";
import DOMPurify from "isomorphic-dompurify";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { prepareContent } from "@/lib/content-processor";
import {
  processIngredientContent,
  usesEditorialArticleLayout,
} from "@/lib/ingredient-content";
import {
  ContentDetailView,
  type ContentDetailRecord,
} from "@/components/admin/detail/ContentDetailView";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}

export default async function AdminContentDetailPage({
  params,
  searchParams,
}: Props) {
  const session = await auth();
  if (!session) {
    redirect("/admin/login");
  }

  const { slug } = await params;
  const { returnTo } = await searchParams;

  const post = await prisma.post.findUnique({
    where: { slug },
    include: {
      author: { select: { id: true, name: true, slug: true } },
      category: { select: { id: true, name: true, slug: true } },
      tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
    },
  });

  if (!post) {
    notFound();
  }

  const renderedPreviewHtml = usesEditorialArticleLayout(post)
    ? processIngredientContent(post.content).html
    : DOMPurify.sanitize(prepareContent(post.content || ""));

  const record: ContentDetailRecord = {
    id: post.id,
    title: post.title,
    slug: post.slug,
    postType: post.postType,
    status: post.status,
    excerpt: post.excerpt,
    metaTitle: post.metaTitle,
    metaDescription: post.metaDescription,
    featuredImageUrl: post.featuredImageUrl,
    featuredImageAlt: post.featuredImageAlt,
    cardImageUrl: post.cardImageUrl,
    readTimeMinutes: post.readTimeMinutes,
    viewCount: post.viewCount,
    factCheckedBy: post.factCheckedBy,
    reviewedBy: post.reviewedBy,
    reviewedAt: post.reviewedAt ? post.reviewedAt.toISOString() : null,
    publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    author: post.author,
    category: post.category,
    tags: (post.tags || []).map((t) => t.tag).filter(Boolean),
    renderedPreviewHtml,
  };

  return <ContentDetailView record={record} returnTo={returnTo} />;
}

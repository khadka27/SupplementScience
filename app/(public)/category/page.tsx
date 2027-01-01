import prisma from "@/lib/prisma";
import { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { toCategoryDirectoryItem } from "@/lib/category-directory";
import { CategoryDirectoryClient } from "@/components/category/CategoryDirectoryClient";

export const dynamic = "force-dynamic";
export const revalidate = 21600;

const baseUrl = ((process.env.NEXT_PUBLIC_BASE_URL &&
  process.env.NEXT_PUBLIC_BASE_URL.replace(
    /^https?:\/\/supplementdecoded\.com/i,
    "https://www.supplementdecoded.com",
  )) ||
  "https://www.supplementdecoded.com") as string;

export const metadata: Metadata = {
  title: "Supplement Categories",
  description:
    "Browse all supplement research categories - independent evidence-based analysis of ingredients, safety, and product claims organized by health topic.",
  alternates: {
    canonical: `${baseUrl}/category`,
  },
};

export default async function CategoriesPage() {
  const [hubCategories, regularCategories] = await Promise.all([
    prisma.category.findMany({
      where: { isHub: true },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { posts: { where: { status: "PUBLISHED" } } },
        },
      },
    }),
    prisma.category.findMany({
      where: { isHub: false },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { posts: { where: { status: "PUBLISHED" } } },
        },
      },
    }),
  ]);

  const categories = [...hubCategories, ...regularCategories].map((category) =>
    toCategoryDirectoryItem({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      metaDescription: category.metaDescription,
      isHub: category.isHub,
      guideCount: category._count?.posts ?? null,
    }),
  );

  return (
    <div className="sd-cat-page">
      <div className="sd-cat-container">
        <header className="sd-cat-header">
          <p className="sd-cat-eyebrow">
            <BookOpen
              className="sd-cat-eyebrow-icon"
              aria-hidden="true"
              strokeWidth={1.85}
            />
            <span>Health Topic Library</span>
          </p>
          <h1 className="sd-cat-h1">
            Browse by <em className="sd-cat-h1-accent">health topic</em>
          </h1>
          <p className="sd-cat-intro">
            Find supplement guides, ingredient research and safety information
            for the topics you care about.
          </p>
        </header>

        <CategoryDirectoryClient initialCategories={categories} />
      </div>
    </div>
  );
}

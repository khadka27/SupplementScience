"use client";

import DOMPurify from "isomorphic-dompurify";
import { useEffect, useState, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { prepareContent } from "@/lib/content-processor";
import {
  processIngredientContent,
  usesEditorialArticleLayout,
  type ProcessedIngredientContent,
} from "@/lib/ingredient-content";
import {
  List,
  Clock,
  Calendar,
  Share2,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ArrowLeft,
  ExternalLink,
  Table as TableIcon,
  MessageSquare,
  Bookmark,
  Microscope,
  Info,
  AlertTriangle,
  ShieldAlert,
  Stethoscope,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Scale,
  Activity,
  ArrowDown,
} from "lucide-react";

import { Post, Source } from "@/lib/types";
import AuthorBox from "./AuthorBox";
import RelatedPosts from "./RelatedPosts";
import { IngredientHero } from "@/components/ingredients/IngredientHero";
import { IngredientToc } from "@/components/ingredients/IngredientToc";
import Breadcrumbs from "./Breadcrumbs";
import TableOfContents from "./TableOfContents";
import ShareButtons from "./ShareButtons";
import { NewsletterForm } from "@/components/NewsletterForm";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { TakeawayBox } from "@/components/article/TakeawayBox";
import { DoctorCallout } from "@/components/article/DoctorCallout";
import { cn, getPostHref } from "@/lib/utils";

interface AdjacentPost {
  title: string;
  slug: string;
  featuredImageUrl?: string | null;
  category?: {
    name: string;
    slug: string;
  } | null;
}

interface BlogPostContentProps {
  post: Post;
  relatedPosts?: Post[];
  processedIngredient?: ProcessedIngredientContent;
  prevPost?: AdjacentPost | null;
  nextPost?: AdjacentPost | null;
}

export default function BlogPostContent({
  post,
  relatedPosts,
  processedIngredient,
  prevPost,
  nextPost,
}: BlogPostContentProps) {
  const isEditorialLayout = usesEditorialArticleLayout(post);
  const isIngredient = isEditorialLayout;
  const isIngredientRoute =
    post.postType === "ingredient" || post.category?.slug === "ingredients";
  const isArthritisRoute =
    post.postType?.toLowerCase() === "arthritis" ||
    post.category?.slug?.toLowerCase() === "arthritis";
  const [activeId, setActiveId] = useState<string>("");
  const [showStickyHeader, setShowStickyHeader] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [currentArticleUrl, setCurrentArticleUrl] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const stickyHeaderRef = useRef<HTMLDivElement>(null);
  const articleContentRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Ensure only one header layer is active in keyboard tab order at a time
  useEffect(() => {
    const banner = document.querySelector<HTMLElement>('header[role="banner"]');
    const strip = document.querySelector<HTMLElement>(".sd-top-announcement");
    const stickyBar = stickyHeaderRef.current;

    if (stickyBar) {
      stickyBar.inert = !showStickyHeader;
    }
    if (banner) {
      banner.inert = showStickyHeader;
    }
    if (strip) {
      strip.inert = showStickyHeader;
    }

    return () => {
      if (banner) banner.inert = false;
      if (strip) strip.inert = false;
    };
  }, [showStickyHeader]);

  const { processedContent, tocHeadings, faqSchema } = useMemo(() => {
    if (isIngredient) {
      const normalized =
        processedIngredient || processIngredientContent(post.content);
      return {
        processedContent: normalized.html,
        tocHeadings: normalized.tocHeadings,
        faqSchema: normalized.faqSchema,
      };
    }

    const rawHtml = DOMPurify.sanitize(prepareContent(post.content));
    const headings: { id: string; text: string; level: number }[] = [];
    let headingIdx = 0;

    const withIds = rawHtml.replace(
      /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,
      (match, tag: string, attrs: string, inner: string) => {
        const text = inner.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
        const existingId = attrs.match(/\sid=["']([^"']+)["']/i)?.[1];
        const slugId =
          existingId ||
          text
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, "")
            .trim()
            .replace(/\s+/g, "-")
            .slice(0, 60) ||
          `heading-${headingIdx}`;
        headingIdx++;
        if (text) {
          headings.push({
            id: slugId,
            text,
            level: tag.toLowerCase() === "h2" ? 2 : 3,
          });
        }
        if (existingId) return match;
        return `<${tag}${attrs} id="${slugId}">${inner}</${tag}>`;
      },
    );

    // Extract visible FAQ pairs from FAQ section (supports h3/h4, strong-question paragraphs, and details/summary)
    const faqs: Array<{ question: string; answer: string }> = [];
    const stripTags = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const faqSectionMatch = withIds.match(
      /<h2[^>]*>[\s\S]*?(?:frequently asked questions|common questions|faq)[\s\S]*?<\/h2>([\s\S]*?)(?=<h2[^>]*>|$)/i,
    );
    if (faqSectionMatch) {
      const faqBody = faqSectionMatch[1];

      // Pattern 1: <h3> or <h4> question followed by one or more <p>
      const headingQRegex = /<h[34][^>]*>([\s\S]*?)<\/h[34]>\s*((?:<p[^>]*>[\s\S]*?<\/p>\s*)+)/gi;
      let m: RegExpExecArray | null;
      while ((m = headingQRegex.exec(faqBody)) !== null) {
        const question = stripTags(m[1]);
        const answer = stripTags(m[2]);
        if (question && answer) {
          faqs.push({ question, answer });
        }
      }

      // Pattern 2: <details><summary>Question</summary>Answer</details>
      if (faqs.length === 0) {
        const detailsRegex = /<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi;
        while ((m = detailsRegex.exec(faqBody)) !== null) {
          const question = stripTags(m[1]);
          const answer = stripTags(m[2]);
          if (question && answer) {
            faqs.push({ question, answer });
          }
        }
      }

      // Pattern 3: <p><strong>Question?</strong></p><p>Answer</p>
      if (faqs.length === 0) {
        const strongQRegex = /<p[^>]*>\s*<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>\s*<\/p>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
        while ((m = strongQRegex.exec(faqBody)) !== null) {
          const question = stripTags(m[1]);
          const answer = stripTags(m[2]);
          if (question && answer) {
            faqs.push({ question, answer });
          }
        }
      }
    }

    const schema =
      faqs.length > 0
        ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
        : null;

    return { processedContent: withIds, tocHeadings: headings, faqSchema: schema };
  }, [post.content, isIngredient, processedIngredient]);

  const displayExcerpt = useMemo(() => {
    if (!post.excerpt) return null;
    const raw = post.excerpt.trim();
    const cleanTitle = post.title.trim();
    if (
      raw === cleanTitle ||
      raw.replaceAll(cleanTitle, "").trim() === "" ||
      raw.length < 10
    ) {
      return `Comprehensive evidence-based evaluation of ${cleanTitle}, analyzing published human clinical research, comparative metrics, and safety profiles.`;
    }
    return raw;
  }, [post.excerpt, post.title]);

  const factCheckedLabel = useMemo(() => {
    const defaultTeam = "SupplementDecoded Research Editorial Team";
    const raw = (post.factCheckedBy || defaultTeam).trim();
    if (/^the\s+/i.test(raw)) {
      return `Fact-checked by ${raw}`;
    }
    return `Fact-checked by the ${raw}`;
  }, [post.factCheckedBy]);

  const getSummaryLinks = (articleUrl: string) => {
    const fullUrl = articleUrl.startsWith("http")
      ? articleUrl
      : `https://www.supplementdecoded.com${articleUrl.startsWith("/") ? "" : "/"}${articleUrl}`;
    const promptText = `Summarize this article and key takeaways: ${fullUrl}`;
    const query = encodeURIComponent(promptText);

    return {
      chatgpt: `https://chatgpt.com/?q=${query}`,
      perplexity: `https://www.perplexity.ai/search/new?q=${query}`,
      copilot: `https://copilot.microsoft.com/?prompt=${query}&q=${query}`,
    };
  };

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const totalHeight =
            document.documentElement.scrollHeight - window.innerHeight;
          const progress =
            totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;

          if (progressBarRef.current) {
            progressBarRef.current.style.width = `${progress}%`;
          }

          if (titleRef.current) {
            const titleBottom =
              titleRef.current.getBoundingClientRect().bottom;
            const isSticky = titleBottom < 0;
            setShowStickyHeader((prev) =>
              prev !== isSticky ? isSticky : prev,
            );
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setCurrentArticleUrl(window.location.href);

    const container = articleContentRef.current;
    if (!container) return;

    const articleUrl = window.location.href;
    const linkByProvider = getSummaryLinks(articleUrl);

    const cleanupFns: Array<() => void> = [];

    const resolveProvider = (rawText: string) => {
      const text = rawText.toLowerCase();
      const normalized = text.replaceAll(/[^a-z]/g, "");

      if (
        text.includes("chatgpt") ||
        text.includes("chat gpt") ||
        normalized.includes("chatgpt")
      ) {
        return "chatgpt";
      }

      if (text.includes("perplexity") || normalized.includes("perplexity")) {
        return "perplexity";
      }

      if (text.includes("copilot") || normalized.includes("copilot")) {
        return "copilot";
      }

      return null;
    };

    container.querySelectorAll("a, button").forEach((element) => {
      const label = [
        element.textContent || "",
        element.getAttribute("aria-label") || "",
        element.getAttribute("title") || "",
      ]
        .join(" ")
        .trim();
      const provider = resolveProvider(label);

      if (!provider) return;
      const targetUrl = linkByProvider[provider];

      if (element instanceof HTMLAnchorElement) {
        element.href = targetUrl;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
        return;
      }

      if (element instanceof HTMLButtonElement) {
        const clickHandler = () => {
          window.open(targetUrl, "_blank", "noopener,noreferrer");
        };
        element.type = "button";
        element.addEventListener("click", clickHandler);
        cleanupFns.push(() =>
          element.removeEventListener("click", clickHandler),
        );
      }
    });

    return () => {
      cleanupFns.forEach((fn) => fn());
    };
  }, [post.slug]);

  const editorialTocHeadings = useMemo(() => {
    if (!isEditorialLayout) return tocHeadings;

    const hasStructuredSources = Boolean(post.sources && post.sources.length > 0);
    if (tocHeadings.length > 0) {
      const hasSourcesInToc = tocHeadings.some((h) =>
        /^(sources|references)$/i.test(h.text.trim()),
      );
      if (hasStructuredSources && !hasSourcesInToc) {
        return [
          ...tocHeadings,
          { id: "ingredient-sources-heading", text: "Sources", level: 2 },
        ];
      }
      return tocHeadings;
    }

    // For arthritis articles without authored H2/H3 headings, link to the real rendered sections
    if (!isArthritisRoute) return tocHeadings;

    const items: { id: string; text: string; level: number }[] = [];
    if (post.excerpt && post.excerpt.trim().length > 0) {
      items.push({ id: "key-takeaways", text: "Key Takeaways", level: 2 });
    }
    items.push({ id: "medical-guidance", text: "Medical Guidance", level: 2 });
    if (processedContent && processedContent.trim().length > 0) {
      items.push({
        id: "article-content",
        text: /<table[\s>]/i.test(processedContent)
          ? "Comparison Overview"
          : "Article Overview",
        level: 2,
      });
    }
    if (hasStructuredSources) {
      items.push({
        id: "ingredient-sources-heading",
        text: "Sources",
        level: 2,
      });
    }
    if (relatedPosts && relatedPosts.length > 0) {
      items.push({
        id: "recommended-reading",
        text: "Recommended Reading",
        level: 2,
      });
    }
    return items;
  }, [
    isEditorialLayout,
    isArthritisRoute,
    tocHeadings,
    post.excerpt,
    post.sources,
    processedContent,
    relatedPosts,
  ]);

  const summaryLinks = getSummaryLinks(currentArticleUrl || getPostHref(post));

  const categoryUrl =
    isIngredientRoute
      ? "/ingredients"
      : post.postType === "guide"
        ? "/guides"
        : post.category
          ? (post.category.isHub ? `/${post.category.slug}` : `/category/${post.category.slug}`)
          : null;

  const categoryName =
    isIngredientRoute
      ? "Ingredients"
      : post.postType === "guide"
        ? "Guides"
        : post.category?.name;

  const breadcrumbItems = [
    { name: "Home", url: "/" },
    ...(categoryUrl && categoryName
      ? [{ name: categoryName, url: categoryUrl }]
      : []),
    { name: post.title, url: getPostHref(post) },
  ];

  return (
    <div
      className={cn(
        "min-h-screen relative pb-24 font-sans selection:bg-primary/20 selection:text-primary transition-colors",
        isEditorialLayout
          ? "bg-[#F6F7F2] dark:bg-[#0C1713] text-[#142F27] dark:text-[#EFF9F3]"
          : "bg-[#FAFAF8] dark:bg-[#070A0E] text-slate-900 dark:text-stone-100",
      )}
    >
      {/* Scroll Progress Bar & Sticky Header (exact 80px height covers Navbar cleanly so only 1 layer is visible) */}
      <div
        ref={stickyHeaderRef}
        aria-hidden={!showStickyHeader}
        className={cn(
          "fixed top-0 left-0 w-full z-[60] backdrop-blur-md border-b transition-transform duration-200 motion-reduce:transition-none transform",
          isIngredient
            ? "bg-[#FCFCF8]/98 dark:bg-[#0D1A15]/98 border-[#DCE5DC] dark:border-[#30483E]"
            : "bg-white/95 dark:bg-[#070B0F]/95 border-slate-200 dark:border-slate-800",
          showStickyHeader ? "translate-y-0" : "-translate-y-full pointer-events-none",
        )}
      >
        <div className="container mx-auto max-w-7xl px-4 h-[80px] flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p
              title={post.title}
              className={cn(
                "font-bold text-sm sm:text-base md:text-lg truncate m-0",
                isIngredient
                  ? "text-[#102E25] dark:text-[#F0F8F3]"
                  : "text-slate-900 dark:text-slate-100",
              )}
            >
              {post.title}
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            {post.author && (
              <div
                className={cn(
                  "hidden md:flex items-center gap-2 text-sm whitespace-nowrap",
                  isIngredient
                    ? "text-[#52685E] dark:text-[#B3CABE]"
                    : "text-slate-600 dark:text-slate-300",
                )}
              >
                <span>{post.author.name}</span>
              </div>
            )}
            <ShareButtons
              title={post.title}
              slug={post.slug}
              orientation="horizontal"
              className="hidden sm:flex"
            />
          </div>
        </div>
        <div
          className={cn(
            "absolute bottom-0 left-0 w-full h-[3px]",
            isIngredient
              ? "bg-[#DCE5DC]/70 dark:bg-[#30483E]/70"
              : "bg-slate-200 dark:bg-slate-800",
          )}
        >
          <div
            ref={progressBarRef}
            className={cn(
              "h-full transition-[width] duration-75 ease-out",
              isIngredient
                ? "bg-[#106249] dark:bg-[#88E3B9]"
                : "bg-emerald-600 dark:bg-emerald-500",
            )}
            style={{ width: "0%" }}
          />
        </div>
      </div>

      <div
        className={cn(
          "w-full max-w-[1400px] mx-auto px-0 sm:px-4 lg:px-6 pb-8",
          isIngredient ? "pt-[92px] sm:pt-[96px]" : "py-2 sm:py-8",
        )}
      >
        {/* Top Navigation */}
        <div
          className={cn(
            "flex items-center justify-between mb-3 sm:mb-6 animate-in fade-in slide-in-from-top-4 duration-700 mx-auto px-3 sm:px-0",
            isIngredient ? "max-w-[1360px]" : "max-w-7xl sm:px-4 sm:mb-8",
          )}
        >
          <Breadcrumbs items={breadcrumbItems} />
        </div>

        {/* Hero Section */}
        {isEditorialLayout ? (
          <IngredientHero
            post={post}
            summaryLinks={summaryLinks}
            titleRef={titleRef}
            imgError={imgError}
            onImgError={() => setImgError(true)}
          />
        ) : (
          <header className="mb-4 sm:mb-10 lg:mb-16 max-w-7xl mx-auto bg-white dark:bg-[#0D1217] border-y sm:border border-slate-200/90 dark:border-slate-800 rounded-none sm:rounded-[2rem] shadow-none sm:shadow-xs overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch">
              {/* Left Content Column */}
              <div
                className={cn(
                  "space-y-3.5 sm:space-y-5 order-2 lg:order-1 p-3.5 sm:p-7 md:p-10 lg:p-12",
                  post.featuredImageUrl && !imgError ? "lg:col-span-7" : "lg:col-span-7",
                )}
              >
                {/* Category & Fact-Checked Badge Strip */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  {post.category && (
                    <Link
                      href={`/category/${post.category.slug}`}
                      className="inline-flex items-center gap-1.5 hover:opacity-80 transition-opacity"
                    >
                      <span className="text-[11px] sm:text-xs font-black text-primary bg-primary/10 border border-primary/20 px-2.5 sm:px-3 py-1 rounded-full uppercase tracking-wider hover:bg-primary hover:text-white transition-all whitespace-nowrap shrink-0">
                        {post.category.name}
                      </span>
                    </Link>
                  )}

                  {/* Editorial Fact-Checked Badge */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 shadow-2xs text-[10px] sm:text-xs font-semibold text-stone-800 dark:text-stone-200 whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{factCheckedLabel}</span>
                  </div>
                </div>

                {/* Title */}
                <h1
                  ref={titleRef}
                  className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-black dark:text-white leading-tight sm:leading-[1.15] tracking-tight break-words"
                >
                  {post.title}
                </h1>

                {/* Author & Meta Info Block */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5 py-3 sm:py-4 border-y border-black/10 dark:border-white/10">
                  {post.author && (
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      {post.author.avatarUrl ? (
                        <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full overflow-hidden border-2 border-primary/20 shrink-0">
                          <Image
                            src={post.author.avatarUrl}
                            alt={post.author.name}
                            fill
                            className="object-cover"
                            unoptimized={
                              post.author.avatarUrl.startsWith("http") ||
                              post.author.avatarUrl.startsWith("/images/")
                            }
                          />
                        </div>
                      ) : (
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs sm:text-base font-black border-2 border-primary/20 shrink-0">
                          {post.author.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <div className="text-[9px] sm:text-[10px] text-gray-500 dark:text-zinc-500 font-bold uppercase tracking-widest mb-0.5">
                          Written by
                        </div>
                        <Link
                          href={`/author/${post.author.slug}`}
                          className="font-bold text-black dark:text-zinc-100 hover:text-primary transition-colors block leading-none text-xs sm:text-sm"
                        >
                          {post.author.name}
                        </Link>
                      </div>
                    </div>
                  )}

                  <div className="hidden sm:block w-px h-8 bg-black/10 dark:bg-white/10" />

                  <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-gray-600 dark:text-zinc-400 flex-wrap">
                    <div className="flex items-center gap-1.5 font-medium whitespace-nowrap">
                      <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary shrink-0" />
                      <span>Last reviewed:</span>
                      <time
                        dateTime={
                          post.reviewedAt?.toString() ||
                          post.updatedAt?.toString() ||
                          post.publishedAt?.toString()
                        }
                        className="font-semibold text-gray-800 dark:text-zinc-200"
                      >
                        {format(
                          new Date(
                            post.reviewedAt ||
                            post.updatedAt ||
                            post.publishedAt ||
                            new Date(),
                          ),
                          "MMM d, yyyy",
                        )}
                      </time>
                    </div>
                    <span className="text-black/20">·</span>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      <span>{post.readTimeMinutes} min read</span>
                    </div>
                    <span className="text-black/20">·</span>
                    <span className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-900/30 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{factCheckedLabel}</span>
                    </span>
                    {post.reviewedBy && (
                      <>
                        <span className="text-black/20">·</span>
                        <span className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          Reviewed by {post.reviewedBy}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Excerpt */}
                {post.excerpt && (
                  <p className="text-xs sm:text-base md:text-lg text-gray-600 dark:text-zinc-400 leading-relaxed">
                    {post.excerpt}
                  </p>
                )}

                {/* AI Summarize Block */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 pt-1">
                  <span className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-zinc-400">
                    Summarize:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <a
                      href={summaryLinks.chatgpt}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-600 dark:hover:border-emerald-500 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 transition-colors shadow-2xs"
                    >
                      ChatGPT
                    </a>
                    <a
                      href={summaryLinks.perplexity}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-600 dark:hover:border-emerald-500 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 transition-colors shadow-2xs"
                    >
                      Perplexity
                    </a>
                    <a
                      href={summaryLinks.copilot}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 hover:border-emerald-600 dark:hover:border-emerald-500 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 transition-colors shadow-2xs"
                    >
                      Copilot
                    </a>
                  </div>
                </div>
              </div>

              {/* Right Image Column */}
              {post.featuredImageUrl && !imgError ? (
                <div className="lg:col-span-5 order-1 lg:order-2">
                  <div className="relative w-full aspect-[16/9] sm:aspect-[16/10] lg:aspect-auto lg:h-full min-h-[180px] sm:min-h-[260px] overflow-hidden bg-slate-100 dark:bg-[#121A15]">
                    <Image
                      src={post.featuredImageUrl}
                      alt={post.featuredImageAlt || post.title}
                      fill
                      className="object-cover hover:scale-105 transition-transform duration-700"
                      priority
                      quality={85}
                      unoptimized={
                        post.featuredImageUrl?.startsWith("http") ||
                        post.featuredImageUrl?.startsWith("https") ||
                        post.featuredImageUrl?.startsWith("/images/")
                      }
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 40vw"
                      onError={() => {
                        setImgError(true);
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
                  </div>
                </div>
              ) : (
                <div className="hidden lg:flex lg:col-span-5 order-1 lg:order-2">
                  <div className="relative w-full h-full min-h-[260px] overflow-hidden bg-gradient-to-br from-emerald-950/20 via-slate-900/40 to-slate-950 flex flex-col items-center justify-center p-6 text-center">
                    <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mb-3 ring-8 ring-primary/5">
                      <Microscope className="w-10 h-10 text-primary" />
                    </div>
                    <span className="text-primary/60 font-black uppercase tracking-[0.2em] text-xs">
                      Scientific Resource
                    </span>
                  </div>
                </div>
              )}
            </div>
          </header>
        )}

        {/* Main Grid Layout */}
        <div
          className={cn(
            isIngredient
              ? editorialTocHeadings.length > 0
                ? "grid grid-cols-1 xl:grid-cols-[296px_minmax(0,1fr)] gap-6 xl:gap-10 max-w-[1360px] mx-auto px-0 sm:px-4 lg:px-6 mt-2 sm:mt-8"
                : "grid grid-cols-1 max-w-[1360px] mx-auto px-0 sm:px-4 lg:px-6 mt-2 sm:mt-8"
              : "grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 max-w-7xl mx-auto px-0 sm:px-4 lg:px-6 mt-2 sm:mt-10",
          )}
        >
          {/* LEFT SIDEBAR: Table of Contents */}
          {(!isIngredient || editorialTocHeadings.length > 0) && (
            <aside
              className={cn(
                "relative min-w-0",
                isIngredient ? "hidden xl:block" : "hidden lg:block lg:col-span-3",
              )}
            >
              {isIngredient ? (
                <IngredientToc headings={editorialTocHeadings} variant="sidebar" />
              ) : (
                <div className="sticky top-24">
                  <div className="bg-white dark:bg-[#0D1217] border border-slate-200/90 dark:border-slate-800 p-5 rounded-2xl shadow-sm max-h-[calc(100vh-7rem)] flex flex-col">
                    <div className="flex items-center gap-2 font-black text-xs text-slate-900 dark:text-slate-100 mb-4 uppercase tracking-widest shrink-0 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <List className="w-3.5 h-3.5 text-primary" />
                      <span>Contents</span>
                    </div>
                    <div className="overflow-y-auto overflow-x-hidden pr-1 scrollbar-thin scrollbar-thumb-primary/30 scrollbar-track-transparent">
                      <TableOfContents initialHeadings={tocHeadings} />
                    </div>
                  </div>
                </div>
              )}
            </aside>
          )}

          {/* MAIN CONTENT Area */}
          <main className={cn("min-w-0 w-full", !isIngredient && "lg:col-span-9")}>
            <article
              className={cn(
                "w-full max-w-4xl mx-auto overflow-hidden transition-colors duration-200",
                isIngredient
                  ? "sd-article bg-[#FFFEFA] dark:bg-[#14231E] border border-[#DCE5DC] dark:border-[#314A40] rounded-2xl sm:rounded-3xl"
                  : "bg-white dark:bg-[#0D1217] border-y sm:border border-slate-200/90 dark:border-slate-800 rounded-none sm:rounded-[2.5rem] shadow-none sm:shadow-lg shadow-black/5 [&_h2]:scroll-mt-24 [&_h3]:scroll-mt-24",
              )}
            >
              <div
                className={cn(
                  isIngredient
                    ? "px-4 sm:px-8 md:px-10 py-6 sm:py-9 md:py-11"
                    : "px-3.5 sm:px-8 md:px-14 lg:px-18 py-5 sm:py-10 md:py-16",
                )}
              >
                {/* Mobile Collapsible TOC */}
                {isEditorialLayout ? (
                  <IngredientToc headings={editorialTocHeadings} variant="mobile" />
                ) : (
                  <div className="lg:hidden mb-6 sm:mb-10 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3 sm:p-5 rounded-xl sm:rounded-2xl">
                    <details className="group [&_summary::-webkit-details-marker]:hidden">
                      <summary className="flex items-center justify-between cursor-pointer list-none select-none py-0.5">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-primary/10 rounded-lg text-primary">
                            <List className="w-4 h-4" />
                          </div>
                          <span className="font-bold text-sm text-slate-900 dark:text-white">
                            Table of Contents
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-semibold text-primary px-2.5 py-1 rounded-full bg-primary/10 hover:bg-primary/20 transition-colors">
                          <span className="group-open:hidden">Show Chapters</span>
                          <span className="hidden group-open:inline">Hide Chapters</span>
                          <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200 group-open:rotate-90" />
                        </div>
                      </summary>
                      <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800 max-h-[50vh] overflow-y-auto pr-1 scrollbar-thin">
                        <TableOfContents initialHeadings={tocHeadings} />
                      </div>
                    </details>
                  </div>
                )}

                {/* Key Takeaways + Combined Medical Notice for Ingredient Variant */}
                {isIngredient ? (
                  <div className="max-w-[720px] mx-auto space-y-4 mb-8 sm:mb-9">
                    {post.excerpt && post.excerpt.trim().length > 0 && (() => {
                      const items = post.excerpt
                        .split(/(?<=[.?!])\s+/)
                        .map((s) => s.trim())
                        .filter((s) => s.length > 10);
                      const list = items.length > 0 ? items : [post.excerpt];
                      return (
                        <section
                          id="key-takeaways"
                          aria-label="Key Takeaways"
                          className="relative overflow-hidden rounded-[16px] bg-[#EAF4EE] dark:bg-[#17362B] border border-[#CBE0D3] dark:border-[#294F40] px-5 py-5 sm:px-6 sm:py-6"
                        >
                          {/* Decorative botanical sprig on right */}
                          <svg
                            viewBox="0 0 120 140"
                            fill="none"
                            aria-hidden="true"
                            className="pointer-events-none select-none absolute right-2 sm:right-4 -bottom-1 h-[118px] sm:h-[136px] w-auto text-[#106249]/18 dark:text-[#88E3B9]/22"
                          >
                            <path
                              d="M38 136C50 104 66 68 86 32"
                              stroke="currentColor"
                              strokeWidth="1.4"
                              strokeLinecap="round"
                            />
                            <path
                              d="M86 32C78 19 87 7 104 5C105 21 96 31 86 32Z"
                              stroke="currentColor"
                              strokeWidth="1.35"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M86 32Q95 19 102 8M92 22L90 15M95 20L100 19"
                              stroke="currentColor"
                              strokeWidth="1.15"
                              strokeLinecap="round"
                            />
                            <path
                              d="M72 57C57 49 51 35 55 21C67 28 74 43 72 57Z"
                              stroke="currentColor"
                              strokeWidth="1.35"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M72 57Q63 39 56 24M65 44L58 40M63 38L66 31"
                              stroke="currentColor"
                              strokeWidth="1.15"
                              strokeLinecap="round"
                            />
                            <path
                              d="M68 64C78 52 94 50 108 55C99 67 82 70 68 64Z"
                              stroke="currentColor"
                              strokeWidth="1.35"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M68 64Q87 59 104 56M83 60L88 55M89 59L94 63"
                              stroke="currentColor"
                              strokeWidth="1.15"
                              strokeLinecap="round"
                            />
                            <path
                              d="M55 94C38 88 27 75 25 60C40 65 52 78 55 94Z"
                              stroke="currentColor"
                              strokeWidth="1.35"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M55 94Q40 78 28 63M44 82L35 80M39 76L41 68"
                              stroke="currentColor"
                              strokeWidth="1.15"
                              strokeLinecap="round"
                            />
                            <path
                              d="M50 104C65 96 81 101 92 114C77 121 60 116 50 104Z"
                              stroke="currentColor"
                              strokeWidth="1.35"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M50 104Q71 109 89 113M66 107L73 103M73 109L77 115"
                              stroke="currentColor"
                              strokeWidth="1.15"
                              strokeLinecap="round"
                            />
                          </svg>

                          <div className="relative z-10 pr-14 sm:pr-24">
                            <div className="flex items-center gap-2.5 mb-2.5">
                              <CheckCircle2
                                className="w-[18px] h-[18px] text-[#106249] dark:text-[#88E3B9] shrink-0"
                                strokeWidth={1.85}
                                aria-hidden="true"
                              />
                              <h2 className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#106249] dark:text-[#88E3B9] m-0">
                                Key Takeaways
                              </h2>
                            </div>
                            {list.length === 1 ? (
                              <p
                                className={cn(
                                  "sd-serif font-semibold leading-[1.48] tracking-[-0.005em] text-[#142F27] dark:text-[#ECF6F0] m-0 max-w-[52ch]",
                                  list[0].length > 90
                                    ? "text-[15.5px] sm:text-[17px]"
                                    : "text-[17px] sm:text-[19px]",
                                )}
                              >
                                {list[0]}
                              </p>
                            ) : (
                              <ul className="space-y-2 m-0 p-0 list-none text-[15.5px] sm:text-[16.5px] leading-[1.6] text-[#1D392F] dark:text-[#E1EDE6]">
                                {list.map((item, i) => (
                                  <li key={i} className="flex items-start gap-2.5">
                                    <span
                                      aria-hidden="true"
                                      className="w-1.5 h-1.5 rounded-full bg-[#106249] dark:bg-[#88E3B9] mt-[0.6em] shrink-0"
                                    />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </section>
                      );
                    })()}

                    <section
                      id="medical-guidance"
                      aria-label="Medical advice and disclaimer"
                      className="rounded-[16px] bg-[#FBF5E9] dark:bg-[#261F17] border border-[#E8D5B5] dark:border-[#3D3122] px-5 py-5 sm:px-7 sm:py-6"
                    >
                      <div>
                        <div className="flex items-center gap-3">
                          <Stethoscope
                            className="w-5 h-5 text-[#9A5812] dark:text-[#F0B268] shrink-0"
                            strokeWidth={1.85}
                            aria-hidden="true"
                          />
                          <h3 className="text-[16px] font-bold leading-[1.35] text-[#8C4D0E] dark:text-[#F0B268] m-0">
                            Talk to your doctor or pharmacist
                          </h3>
                        </div>
                        <p className="mt-2 sm:pl-8 text-[15px] sm:text-[15.5px] leading-[1.65] font-normal not-italic text-[#463623] dark:text-[#DFD8CC] m-0">
                          The information on this page is for educational purposes only and does not replace professional medical advice. Before starting, stopping, or changing any supplement, talk to your doctor, pharmacist, or a qualified healthcare provider.
                        </p>
                      </div>

                      <div
                        role="separator"
                        className="my-5 h-px w-full bg-[#E8D5B5] dark:bg-[#3D3122]"
                      />

                      <div>
                        <div className="flex items-center gap-3">
                          <ShieldAlert
                            className="w-5 h-5 text-[#9A5812] dark:text-[#F0B268] shrink-0"
                            strokeWidth={1.85}
                            aria-hidden="true"
                          />
                          <h3 className="text-[16px] font-bold leading-[1.35] text-[#8C4D0E] dark:text-[#F0B268] m-0">
                            Medical disclaimer
                          </h3>
                        </div>
                        <div className="mt-2 sm:pl-8 space-y-2.5 text-[15px] sm:text-[15.5px] leading-[1.65] font-normal not-italic text-[#463623] dark:text-[#DFD8CC]">
                          <p className="m-0">
                            This article is for informational purposes only and does not constitute medical advice. Always consult a healthcare professional before starting any new supplement regimen.
                          </p>
                          <p className="m-0">
                            Read our{" "}
                            <Link
                              href="/medical-expert-review"
                              className="text-[#08634B] dark:text-[#88E3B9] underline underline-offset-4 decoration-[#08634B]/60 dark:decoration-[#88E3B9]/60 hover:decoration-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08634B] dark:focus-visible:ring-[#88E3B9] rounded-xs"
                            >
                              Medical / Expert Review Policy
                            </Link>{" "}
                            and{" "}
                            <Link
                              href="/medical-disclaimer"
                              className="text-[#08634B] dark:text-[#88E3B9] underline underline-offset-4 decoration-[#08634B]/60 dark:decoration-[#88E3B9]/60 hover:decoration-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08634B] dark:focus-visible:ring-[#88E3B9] rounded-xs"
                            >
                              Medical Disclaimer
                            </Link>{" "}
                            for details.
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>
                ) : (
                  <>
                    {/* Key Takeaways Box - 3-5 quick bullets readable in 30 seconds */}
                    {post.excerpt && (
                      <TakeawayBox
                        items={
                          post.excerpt
                            .split(/(?<=[.?!])\s+/)
                            .map((s) => s.trim())
                            .filter((s) => s.length > 10).length > 0
                            ? post.excerpt
                              .split(/(?<=[.?!])\s+/)
                              .map((s) => s.trim())
                              .filter((s) => s.length > 10)
                            : [post.excerpt]
                        }
                      />
                    )}

                    {/* Doctor / Pharmacist Consultation Callout */}
                    <DoctorCallout />

                    {/* Medical Disclaimer */}
                    <div className="mb-6 sm:mb-12 bg-amber-50/60 dark:bg-amber-950/20 border-l-4 border-amber-500 rounded-r-xl sm:rounded-r-2xl p-3.5 sm:p-5 shadow-2xs flex gap-3 sm:gap-4 items-start">
                      <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider mb-1.5 whitespace-nowrap">
                          Medical Disclaimer
                        </h4>
                        <p className="text-xs sm:text-sm text-amber-900/80 dark:text-amber-200/70 leading-relaxed italic">
                          This article is for informational purposes only and does
                          not constitute medical advice. Always consult with a
                          qualified healthcare professional before starting any new
                          supplement regimen.
                        </p>
                        <p className="text-xs sm:text-sm text-amber-900/90 dark:text-amber-200/70 leading-relaxed mt-2 sm:mt-2.5">
                          Read our{" "}
                          <Link
                            href="/medical-expert-review"
                            className="font-semibold underline underline-offset-2 hover:text-amber-700 dark:hover:text-amber-300"
                          >
                            Medical / Expert Review Policy
                          </Link>{" "}
                          and{" "}
                          <Link
                            href="/medical-disclaimer"
                            className="font-semibold underline underline-offset-2 hover:text-amber-700 dark:hover:text-amber-300"
                          >
                            Medical Disclaimer
                          </Link>{" "}
                          for details.
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* FAQPage JSON-LD from visible FAQ */}
                {faqSchema && (
                  <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                      __html: JSON.stringify(faqSchema),
                    }}
                  />
                )}

                {/* Main Article Content */}
                <div
                  id="article-content"
                  ref={articleContentRef}
                  className={cn(
                    "break-words",
                    isEditorialLayout
                      ? "sd-prose"
                      : "prose prose-base sm:prose-lg dark:prose-invert max-w-none blog-content-enhanced",
                  )}
                  dangerouslySetInnerHTML={{
                    __html: processedContent,
                  }}
                />

                {/* Citations / Sources */}
                {post.sources && post.sources.length > 0 && (
                  isEditorialLayout ? (
                    <section
                      aria-labelledby="ingredient-sources-heading"
                      className="max-w-[720px] mx-auto mt-10 sm:mt-12 pt-8 border-t border-[#DCE5DC] dark:border-[#314A40]"
                    >
                      <h2
                        id="ingredient-sources-heading"
                        className="relative pl-[0.95rem] font-sans text-[clamp(1.375rem,2.1vw,1.8rem)] font-bold tracking-[-0.025em] leading-[1.26] text-[#142F27] dark:text-[#EFF9F3] mb-4 before:content-[''] before:absolute before:left-0 before:top-[0.16em] before:bottom-[0.14em] before:w-[3.5px] before:rounded-full before:bg-[#08634B] dark:before:bg-[#88E3B9]"
                      >
                        Sources
                      </h2>
                      <ol className="divide-y divide-[#DCE5DC] dark:divide-[#314A40] m-0 p-0 list-none">
                        {post.sources.map((source: Source, index: number) => {
                          const isExternal =
                            Boolean(source.url) &&
                            /^https?:\/\//i.test(source.url) &&
                            !source.url.includes("supplementdecoded.com");
                          return (
                            <li
                              key={index}
                              className="py-3.5 first:pt-1 last:pb-1 grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-2"
                            >
                              <span
                                aria-hidden="true"
                                className="tabular-nums text-xs font-semibold text-[#52685E] dark:text-[#B3CABE] select-none"
                              >
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <div className="min-w-0">
                                {source.url ? (
                                  <a
                                    href={source.url}
                                    target={isExternal ? "_blank" : undefined}
                                    rel={isExternal ? "noopener noreferrer" : undefined}
                                    className="text-[15px] sm:text-[16px] font-medium leading-snug text-[#08634B] dark:text-[#88E3B9] underline underline-offset-3 decoration-[#08634B]/50 dark:decoration-[#88E3B9]/50 hover:decoration-current break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#08634B] dark:focus-visible:ring-[#88E3B9] rounded-xs"
                                  >
                                    <span>{source.title}</span>
                                    {isExternal && (
                                      <ExternalLink
                                        className="inline-block w-3.5 h-3.5 ml-1.5 -mt-0.5 opacity-75"
                                        aria-label="(opens in a new tab)"
                                      />
                                    )}
                                  </a>
                                ) : (
                                  <span className="text-[15px] sm:text-[16px] font-medium leading-snug text-[#142F27] dark:text-[#EFF9F3] break-words">
                                    {source.title}
                                  </span>
                                )}
                                {source.description && (
                                  <p className="text-[13px] sm:text-[14px] text-[#52685E] dark:text-[#B3CABE] mt-1 mb-0 leading-relaxed break-words">
                                    {source.description}
                                  </p>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                  ) : (
                    <div className="mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2.5 mb-4 text-slate-900 dark:text-white">
                        <div className="bg-emerald-50 dark:bg-emerald-950/60 p-2 rounded-lg border border-emerald-100 dark:border-emerald-800/60">
                          <Microscope className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div>
                          <h3 className="text-base sm:text-lg font-bold m-0 tracking-tight leading-none">
                            Scientific References
                          </h3>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider mt-1">
                            Evidence Based · {post.sources.length} {post.sources.length === 1 ? "Source" : "Sources"}
                          </p>
                        </div>
                      </div>
                      <div className="grid gap-2">
                        {post.sources.map((source: Source, index: number) => (
                          <div
                            key={index}
                            className="flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800/80 hover:border-emerald-500/40 hover:bg-white dark:hover:bg-slate-900 transition-all duration-200 group/source"
                          >
                            <span className="text-emerald-700 dark:text-emerald-400 font-mono text-[11px] font-bold mt-0.5 shrink-0 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <div className="flex-1 min-w-0">
                              <a
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-slate-900 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold inline-flex items-center gap-1.5 transition-colors text-xs sm:text-sm leading-snug"
                              >
                                <span className="break-words">{source.title}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 opacity-50 group-hover/source:opacity-100 transition-opacity" />
                              </a>
                              {source.description && (
                                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed break-words">
                                  {source.description}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            </article>

            {/* Tags Section - Outside but below the card */}
            {(() => {
              const validTags = (post.tags || [])
                .map((rawTag: any) => rawTag?.tag || rawTag)
                .filter((t: any) => t && t.slug && t.name);
              if (validTags.length === 0) return null;
              if (isEditorialLayout) {
                return (
                  <section
                    aria-label="Related topics"
                    className="max-w-4xl mx-auto mt-6 sm:mt-8 mb-6 sm:mb-10 px-3.5 sm:px-0"
                  >
                    <h4 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#52685E] dark:text-[#B3CABE] mb-3">
                      Related topics
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {validTags.map((tag: any) => (
                        <Link
                          key={tag.id || tag.slug}
                          href={`/tag/${tag.slug}`}
                          className="px-3.5 py-1.5 rounded-full bg-[#FFFEFA] dark:bg-[#14231E] border border-[#DCE5DC] dark:border-[#314A40] text-xs sm:text-sm font-medium text-[#142F27] dark:text-[#EFF9F3] hover:bg-[#EAF4EE] dark:hover:bg-[#1B332A] hover:border-[#106249] dark:hover:border-[#88E3B9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#106249] dark:focus-visible:ring-[#88E3B9]"
                        >
                          {tag.name}
                        </Link>
                      ))}
                    </div>
                  </section>
                );
              }
              return (
                <div className="mt-6 sm:mt-12 mb-8 sm:mb-16 px-3.5 sm:px-6">
                  <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-3 sm:mb-6 flex items-center gap-3">
                    <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
                    Explore Related Topics
                    <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
                  </h4>
                  <div className="flex flex-wrap gap-2 sm:gap-2.5">
                    {validTags.map((tag: any) => (
                      <Link
                        key={tag.id || tag.slug}
                        href={`/tag/${tag.slug}`}
                        className="px-3 py-1.5 sm:px-5 sm:py-2.5 bg-white dark:bg-[#0D1217] border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 hover:border-emerald-600 hover:text-emerald-600 dark:hover:text-emerald-400 hover:shadow-xs transition-all"
                      >
                        # {tag.name}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Recall & Safety Alerts Signup Callout (for recall/safety articles) */}
            {(post.category?.slug === "supplement-safety" ||
              post.slug?.includes("recall") ||
              post.slug?.includes("fda-warning") ||
              post.title?.toLowerCase().includes("recall") ||
              post.title?.toLowerCase().includes("fda warning")) && (
                <div className="mt-6 sm:mt-8 mb-6 px-1 sm:px-6">
                  <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/20 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm sm:text-base font-bold text-amber-950 dark:text-amber-200">
                        Get FDA Recall &amp; Tainted Supplement Alerts
                      </h4>
                      <p className="text-xs sm:text-sm text-amber-900/80 dark:text-amber-200/75 mt-1">
                        Free double opt-in email alerts when new FDA warnings, undeclared drug findings, or recalls are published.
                      </p>
                    </div>
                    <a
                      href="https://supplementdecoded.kit.com/recall-alerts"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors shrink-0"
                    >
                      Join Recall Alerts →
                    </a>
                  </div>
                </div>
              )}

            {/* Newsletter Subscription */}
            <div
              className={cn(
                "mt-6 sm:mt-8 mb-8 sm:mb-16",
                isEditorialLayout
                  ? "max-w-4xl mx-auto px-3.5 sm:px-0"
                  : "px-1 sm:px-6",
              )}
            >
              <NewsletterForm
                variant={isEditorialLayout ? "ingredient" : "default"}
              />
            </div>

            {/* Prev/Next Navigation */}
            {(prevPost || nextPost) && (
              <div className="mt-6 sm:mt-12 grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-6 border-t border-slate-200 dark:border-slate-800 pt-6 sm:pt-12 px-1 sm:px-6">
                {prevPost ? (
                  <Link
                    href={getPostHref(prevPost)}
                    className="group flex flex-col items-start text-left space-y-2 sm:space-y-3 p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1217] hover:border-emerald-600 dark:hover:border-emerald-500 transition-all shadow-2xs"
                  >
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                      <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Previous Article
                    </div>
                    <h4 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
                      {prevPost.title}
                    </h4>
                  </Link>
                ) : (
                  <div />
                )}

                {nextPost ? (
                  <Link
                    href={getPostHref(nextPost)}
                    className="group flex flex-col items-end text-right space-y-2 sm:space-y-3 p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1217] hover:border-emerald-600 dark:hover:border-emerald-500 transition-all shadow-2xs"
                  >
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                      Next Article <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                    <h4 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
                      {nextPost.title}
                    </h4>
                  </Link>
                ) : (
                  <div />
                )}
              </div>
            )}

            {/* Related Posts */}
            {relatedPosts && relatedPosts.length > 0 && (
              <div
                id="recommended-reading"
                className={cn(
                  "mt-10 sm:mt-16",
                  isIngredient && "max-w-4xl mx-auto px-3.5 sm:px-0",
                )}
              >
                <div
                  className={cn(
                    "flex items-center justify-between mb-4 sm:mb-6",
                    !isIngredient && "px-2 sm:px-6",
                  )}
                >
                  <h3
                    className={cn(
                      "text-lg sm:text-2xl font-bold tracking-tight",
                      isIngredient
                        ? "font-[Georgia,serif] text-[#142F27] dark:text-[#EFF9F3]"
                        : "font-black text-slate-900 dark:text-white",
                    )}
                  >
                    Recommended Reading
                  </h3>
                  <Link
                    href={
                      post.category
                        ? post.category.isHub
                          ? `/${post.category.slug}`
                          : `/category/${post.category.slug}`
                        : "/category/supplement-safety"
                    }
                    className={cn(
                      "hover:underline font-bold text-xs sm:text-sm tracking-wider uppercase",
                      isIngredient
                        ? "text-[#08634B] dark:text-[#88E3B9]"
                        : "text-emerald-700 dark:text-emerald-400",
                    )}
                  >
                    View All
                  </Link>
                </div>
                <div className={cn(!isIngredient && "px-1 sm:px-6")}>
                  <RelatedPosts
                    posts={relatedPosts}
                    currentPostId={post.id}
                    variant={isIngredient ? "ingredient" : "default"}
                  />
                </div>
              </div>
            )}

            {/* Footer Share Block */}
            <div
              className={cn(
                "mt-10 sm:mt-16",
                isIngredient ? "max-w-4xl mx-auto px-3.5 sm:px-0" : "px-1 sm:px-6",
              )}
            >
              <div
                className={cn(
                  "p-5 sm:p-8 text-center",
                  isIngredient
                    ? "bg-[#FFFEFA] dark:bg-[#14231E] border border-[#DCE5DC] dark:border-[#314A40] rounded-2xl sm:rounded-3xl"
                    : "bg-slate-100 dark:bg-[#0D1217] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-[2.5rem] shadow-xs sm:shadow-md",
                )}
              >
                <div className="flex items-center justify-center gap-2 sm:gap-3 text-sm sm:text-lg font-black text-slate-900 dark:text-white uppercase tracking-wider mb-3 sm:mb-6">
                  <Share2 className="w-4 h-4 sm:w-6 sm:h-6 text-emerald-600 dark:text-emerald-400" />
                  <span>Share This Scientific Review</span>
                </div>
                <div className="flex justify-center">
                  <ShareButtons
                    title={post.title}
                    slug={post.slug}
                    orientation="horizontal"
                    className="flex-wrap justify-center gap-2.5 sm:gap-4"
                  />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-3 sm:mt-6 font-bold italic">
                  &ldquo;Knowledge is meant to be shared.&rdquo;
                </p>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

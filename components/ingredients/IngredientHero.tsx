"use client";

import React, { useId } from "react";
import Link from "next/link";
import Image from "next/image";
import { format } from "date-fns";
import {
  Leaf,
  Calendar,
  Clock,
  CheckCircle2,
  MessageSquareText,
} from "lucide-react";
import { Post } from "@/lib/types";

interface IngredientHeroProps {
  post: Post;
  summaryLinks: {
    chatgpt: string;
    perplexity: string;
    copilot: string;
  };
  titleRef?: React.RefObject<HTMLHeadingElement | null>;
  imgError: boolean;
  onImgError: () => void;
}

function OpenAILogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" />
    </svg>
  );
}

function PerplexityLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2v20M4.5 6.5l7.5 5 7.5-5M4.5 17.5l7.5-5 7.5 5M6 3.5v6h12v-6M6 20.5v-6h12v6" />
    </svg>
  );
}

function CopilotLogo({ uid }: { uid: string }) {
  const g1 = `copilot-g1-${uid}`;
  const g2 = `copilot-g2-${uid}`;
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={g1} x1="2" y1="4" x2="14" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0078D4" />
          <stop offset="100%" stopColor="#28AFEA" />
        </linearGradient>
        <linearGradient id={g2} x1="10" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3CCBF4" />
          <stop offset="100%" stopColor="#107C10" />
        </linearGradient>
      </defs>
      <path
        d="M11.4 4.5C9.2 4.5 7.5 6.1 7.1 8.2L5.3 17.1C5 18.4 6 19.5 7.3 19.5H10.2C11.1 19.5 11.9 18.9 12.1 18L13.8 9.8C14.1 8.5 15.2 7.5 16.5 7.5H18.2C17.6 5.7 15.9 4.5 13.9 4.5H11.4Z"
        fill={`url(#${g1})`}
      />
      <path
        d="M12.6 19.5C14.8 19.5 16.5 17.9 16.9 15.8L18.7 6.9C19 5.6 18 4.5 16.7 4.5H13.8C12.9 4.5 12.1 5.1 11.9 6L10.2 14.2C9.9 15.5 8.8 16.5 7.5 16.5H5.8C6.4 18.3 8.1 19.5 10.1 19.5H12.6Z"
        fill={`url(#${g2})`}
        opacity="0.9"
      />
    </svg>
  );
}

function formatDisplayTitle(title: string): string {
  // Keep "Evidence-Based" together using a non-breaking hyphen in visual display
  return title.replace(/Evidence-Based/g, "Evidence\u2011Based");
}

function getIngredientFallbackImage(slug?: string): string | null {
  switch (slug) {
    case "ashwagandha":
      return "/images/ashwagandha_bottle.jpg";
    case "creatine-monohydrate":
      return "/images/creatine_bottle.jpg";
    case "magnesium-glycinate":
      return "/images/magnesium_bottle.jpg";
    default:
      return null;
  }
}

export function IngredientHero({
  post,
  summaryLinks,
  titleRef,
  imgError,
  onImgError,
}: IngredientHeroProps) {
  const uid = useId();
  const resolvedImageUrl =
    post.featuredImageUrl ||
    post.cardImageUrl ||
    getIngredientFallbackImage(post.slug);
  const hasImage = Boolean(resolvedImageUrl && !imgError);

  const hasReviewedAt = Boolean(post.reviewedAt);
  const dateValue =
    post.reviewedAt || post.updatedAt || post.publishedAt || new Date();
  const dateLabel = hasReviewedAt
    ? "Last reviewed:"
    : post.updatedAt &&
      post.publishedAt &&
      new Date(post.updatedAt).getTime() >
      new Date(post.publishedAt).getTime() + 86400000
      ? "Updated:"
      : "Published:";

  const reviewedBy = post.reviewedBy?.trim() || "";
  const factCheckedBy = post.factCheckedBy?.trim() || "";
  const sameTeam =
    reviewedBy &&
    factCheckedBy &&
    reviewedBy.toLowerCase() === factCheckedBy.toLowerCase();

  const categoryHref = post.category
    ? post.category.slug === "ingredients"
      ? "/ingredients"
      : post.category.isHub
        ? `/${post.category.slug}`
        : `/category/${post.category.slug}`
    : "/ingredients";

  const categoryLabel = post.category?.name || "Ingredients";
  const isIngredientPost =
    post.postType === "ingredient" || post.category?.slug === "ingredients";

  return (
    <header
      className="@container mb-6 sm:mb-10 lg:mb-14 max-w-[1360px] mx-auto bg-[#FCFCF8] dark:bg-[#111D19] border border-[#DCE6DE] dark:border-[#334940] rounded-[16px] sm:rounded-[24px] overflow-hidden transition-colors"
      aria-label={
        isIngredientPost
          ? "Ingredient Monograph Header"
          : `${categoryLabel} Article Header`
      }
    >
      <div
        className={
          hasImage
            ? "grid grid-cols-1 @[900px]:grid-cols-[minmax(0,60fr)_minmax(0,40fr)] @[1100px]:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] items-stretch"
            : "grid grid-cols-1"
        }
      >
        {/* Text Column */}
        <div className="min-w-0 p-4 sm:p-6 @[600px]:p-7 @[900px]:p-8 @[1100px]:p-12 @[1240px]:p-14 flex flex-col justify-center">
          {/* 1. Category */}
          <div className="mb-3 sm:mb-4">
            <Link
              href={categoryHref}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#11654F] dark:text-[#80DDBB] hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#11654F] dark:focus-visible:ring-[#80DDBB] focus-visible:ring-offset-2 rounded-sm"
            >
              <Leaf className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{categoryLabel}</span>
            </Link>
          </div>

          {/* 2. Headline */}
          <h1
            ref={titleRef}
            className="font-serif font-bold text-[#102E25] dark:text-[#F0F7F3] leading-[1.12] tracking-[-0.03em] text-[clamp(1.875rem,3.2vw,3.375rem)] @[900px]:text-[clamp(2.25rem,3vw,2.75rem)] @[1100px]:text-[clamp(2.5rem,3.4vw,3.375rem)] [text-wrap:balance] break-words"
          >
            {formatDisplayTitle(post.title)}
          </h1>

          {/* 3. Introduction (Excerpt) */}
          {post.excerpt && post.excerpt.trim().length > 0 && (
            <p className="mt-4 sm:mt-5 text-[16px] sm:text-[17px] @[1100px]:text-[18px] leading-[1.55] text-[#475E55] dark:text-[#BBCEC5] max-w-[62ch] font-normal">
              {post.excerpt}
            </p>
          )}

          {/* Mobile/Tablet Illustration (< 900px) sits between intro and byline */}
          {hasImage && (
            <figure className="mt-5 @[900px]:hidden">
              <div className="relative w-full h-[200px] sm:h-[240px] rounded-xl overflow-hidden bg-[#F4F4F4] border border-[#DCE6DE] dark:border-[#334940]">
                <Image
                  src={resolvedImageUrl!}
                  alt={post.featuredImageAlt || post.title}
                  fill
                  priority
                  quality={85}
                  sizes="(max-width: 899px) 100vw, 42vw"
                  className="object-contain p-3"
                  unoptimized={
                    resolvedImageUrl!.startsWith("http") ||
                    resolvedImageUrl!.startsWith("/images/")
                  }
                  onError={onImgError}
                />
              </div>
            </figure>
          )}

          {/* Subtle Divider */}
          <hr className="my-5 sm:my-6 border-0 border-t border-[#DCE6DE] dark:border-[#334940]" />

          {/* 4. Byline */}
          {post.author && (
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 min-w-0">
              {post.author.avatarUrl ? (
                <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border border-[#DCE6DE] dark:border-[#334940] shrink-0">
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
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#EBF3EE] dark:bg-[#192A24] text-[#11654F] dark:text-[#80DDBB] flex items-center justify-center text-sm font-bold border border-[#DCE6DE] dark:border-[#334940] shrink-0">
                  {post.author.name.charAt(0)}
                </div>
              )}
              <div className="min-w-0">
                <Link
                  href={`/author/${post.author.slug}`}
                  className="text-sm sm:text-[15px] font-semibold text-[#102E25] dark:text-[#F0F7F3] hover:text-[#11654F] dark:hover:text-[#80DDBB] transition-colors break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#11654F] dark:focus-visible:ring-[#80DDBB] focus-visible:ring-offset-2 rounded-sm"
                >
                  By {post.author.name}
                </Link>
              </div>
            </div>
          )}

          {/* 5. Details (Date & Reading Time) */}
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] sm:text-sm text-[#475E55] dark:text-[#BBCEC5]">
            <div className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#11654F] dark:text-[#80DDBB] shrink-0" aria-hidden="true" />
              <span>{dateLabel}</span>
              <time
                dateTime={new Date(dateValue).toISOString()}
                className="font-medium text-[#102E25] dark:text-[#F0F7F3]"
              >
                {format(new Date(dateValue), "MMM d, yyyy")}
              </time>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#11654F] dark:text-[#80DDBB] shrink-0" aria-hidden="true" />
              <span>{post.readTimeMinutes} min read</span>
            </div>
          </div>

          {/* 6. Editorial Credit */}
          {(reviewedBy || factCheckedBy) && (
            <div className="mt-2.5 flex items-start gap-2 text-[14px] leading-snug text-[#11654F] dark:text-[#80DDBB]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 break-words">
                {sameTeam ? (
                  <span>Reviewed and fact-checked by {reviewedBy}</span>
                ) : (
                  <span>
                    {reviewedBy && <>Reviewed by {reviewedBy}</>}
                    {reviewedBy && factCheckedBy && " · "}
                    {factCheckedBy && <>Fact-checked by {factCheckedBy}</>}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* 7. Summary Actions */}
          <div className="@container mt-5 sm:mt-6" role="group" aria-labelledby={`summarize-label-${uid}`}>
            <div className="flex flex-col gap-2.5">
              <div
                id={`summarize-label-${uid}`}
                className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[#475E55] dark:text-[#BBCEC5] shrink-0"
              >
                <MessageSquareText className="w-3.5 h-3.5 text-[#11654F] dark:text-[#80DDBB]" aria-hidden="true" />
                <span>Summarize with AI</span>
              </div>

              <div className="grid grid-cols-1 @[290px]:grid-cols-3 gap-2.5 max-w-[520px]">
                <a
                  href={summaryLinks.chatgpt}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Summarize with ChatGPT (opens in a new tab)"
                  className="inline-flex flex-row @[290px]:flex-col @[440px]:flex-row items-center justify-start @[290px]:justify-center gap-2 @[290px]:gap-1.5 @[440px]:gap-2 min-h-[48px] @[290px]:min-h-[64px] @[440px]:min-h-[46px] px-3.5 @[290px]:px-2 @[440px]:px-3.5 rounded-[12px] border border-[#DCE6DE] dark:border-[#334940] bg-white/80 dark:bg-[#162620] text-[#102E25] dark:text-[#F0F7F3] text-[13px] @[440px]:text-[14px] font-semibold hover:bg-[#EBF3EE] dark:hover:bg-[#1D3129] hover:border-[#11654F]/50 dark:hover:border-[#80DDBB]/50 hover:-translate-y-[1px] transition-all duration-150 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#11654F] dark:focus-visible:ring-[#80DDBB] focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  <OpenAILogo />
                  <span>ChatGPT</span>
                </a>

                <a
                  href={summaryLinks.perplexity}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Summarize with Perplexity (opens in a new tab)"
                  className="inline-flex flex-row @[290px]:flex-col @[440px]:flex-row items-center justify-start @[290px]:justify-center gap-2 @[290px]:gap-1.5 @[440px]:gap-2 min-h-[48px] @[290px]:min-h-[64px] @[440px]:min-h-[46px] px-3.5 @[290px]:px-2 @[440px]:px-3.5 rounded-[12px] border border-[#DCE6DE] dark:border-[#334940] bg-white/80 dark:bg-[#162620] text-[#102E25] dark:text-[#F0F7F3] text-[13px] @[440px]:text-[14px] font-semibold hover:bg-[#EBF3EE] dark:hover:bg-[#1D3129] hover:border-[#11654F]/50 dark:hover:border-[#80DDBB]/50 hover:-translate-y-[1px] transition-all duration-150 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#11654F] dark:focus-visible:ring-[#80DDBB] focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  <PerplexityLogo />
                  <span>Perplexity</span>
                </a>

                <a
                  href={summaryLinks.copilot}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Summarize with Copilot (opens in a new tab)"
                  className="inline-flex flex-row @[290px]:flex-col @[440px]:flex-row items-center justify-start @[290px]:justify-center gap-2 @[290px]:gap-1.5 @[440px]:gap-2 min-h-[48px] @[290px]:min-h-[64px] @[440px]:min-h-[46px] px-3.5 @[290px]:px-2 @[440px]:px-3.5 rounded-[12px] border border-[#DCE6DE] dark:border-[#334940] bg-white/80 dark:bg-[#162620] text-[#102E25] dark:text-[#F0F7F3] text-[13px] @[440px]:text-[14px] font-semibold hover:bg-[#EBF3EE] dark:hover:bg-[#1D3129] hover:border-[#11654F]/50 dark:hover:border-[#80DDBB]/50 hover:-translate-y-[1px] transition-all duration-150 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#11654F] dark:focus-visible:ring-[#80DDBB] focus-visible:ring-offset-2 whitespace-nowrap"
                >
                  <CopilotLogo uid={uid} />
                  <span>Copilot</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Illustration (>= 900px) - neutral studio matte matching opaque product photos */}
        {hasImage && (
          <figure className="hidden @[900px]:flex items-center justify-center bg-[#F4F4F4] border-l border-[#DCE6DE] dark:border-[#334940] relative p-6">
            <div className="relative w-full aspect-square max-h-[340px] mx-auto">
              <Image
                src={resolvedImageUrl!}
                alt={post.featuredImageAlt || post.title}
                fill
                priority
                quality={85}
                sizes="(max-width: 899px) 100vw, 42vw"
                className="object-contain"
                unoptimized={
                  resolvedImageUrl!.startsWith("http") ||
                  resolvedImageUrl!.startsWith("/images/")
                }
                onError={onImgError}
              />
            </div>
          </figure>
        )}
      </div>
    </header>
  );
}

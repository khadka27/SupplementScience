import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import {
  Clock,
  Calendar,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  FileText,
  Leaf,
} from "lucide-react";
import { Post } from "@/lib/types";
import { getPostHref } from "@/lib/utils";

interface RelatedPostsProps {
  posts: Post[];
  currentPostId?: string;
  variant?: "default" | "ingredient";
}

function getCleanExcerpt(post: Post): string {
  if (post.excerpt && post.excerpt.trim().length > 0) {
    return post.excerpt.trim();
  }
  if (post.content && post.content.trim().length > 0) {
    const clean = post.content
      .replace(/<[^>]*>/g, " ")
      .replace(/#+\s+/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_~`]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (clean.length > 20) {
      return clean.length > 130 ? clean.slice(0, 127) + "..." : clean;
    }
  }
  const titleLower = (post.title || "").toLowerCase();
  if (titleLower.includes("recall")) {
    return "Official recall notice details, lot numbers, potential contamination risks, and safety advice.";
  }
  if (titleLower.includes("fda warning") || titleLower.includes("warning")) {
    return "Regulatory inspection findings, undisclosed active ingredients, and health risk analysis.";
  }
  if (titleLower.includes("review")) {
    return "Independent ingredient dosage audit, label claim verification, and clinical safety evaluation.";
  }
  return "Evidence-based synthesis, peer-reviewed clinical research breakdown, and safety findings.";
}

function getBadgeInfo(post: Post) {
  const titleLower = (post.title || "").toLowerCase();
  const slugLower = (post.slug || "").toLowerCase();

  if (titleLower.includes("recall") || slugLower.includes("recall")) {
    return {
      label: "Safety Recall",
      variant: "alert" as const,
      icon: AlertTriangle,
      badgeClass:
        "bg-amber-50 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border-amber-200/80 dark:border-amber-800/60",
      iconClass: "text-amber-600 dark:text-amber-400",
    };
  }

  if (
    titleLower.includes("fda warning") ||
    slugLower.includes("fda-warning") ||
    titleLower.includes("warning")
  ) {
    return {
      label: "FDA Warning",
      variant: "warning" as const,
      icon: ShieldAlert,
      badgeClass:
        "bg-rose-50 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200 border-rose-200/80 dark:border-rose-800/60",
      iconClass: "text-rose-600 dark:text-rose-400",
    };
  }

  if (titleLower.includes("review") || slugLower.includes("review")) {
    return {
      label: "Product Review",
      variant: "review" as const,
      icon: ShieldCheck,
      badgeClass:
        "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/60",
      iconClass: "text-emerald-600 dark:text-emerald-400",
    };
  }

  return {
    label: post.category?.name || "Evidence Guide",
    variant: "guide" as const,
    icon: FileText,
    badgeClass:
      "bg-slate-100 text-slate-800 dark:bg-slate-800/80 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80",
    iconClass: "text-emerald-600 dark:text-emerald-400",
  };
}

export default function RelatedPosts({
  posts,
  currentPostId,
  variant = "default",
}: RelatedPostsProps) {
  const displayPosts = currentPostId
    ? posts.filter((p) => p.id !== currentPostId).slice(0, 6)
    : posts.slice(0, 6);

  if (displayPosts.length === 0) return null;

  const isIngredient = variant === "ingredient";

  return (
    <div className="@container my-6 sm:my-10">
      <div className="grid grid-cols-1 @[520px]:grid-cols-2 @[820px]:grid-cols-3 gap-5">
        {displayPosts.map((post) => {
          const imageSrc = post.cardImageUrl || post.featuredImageUrl;
          const badge = getBadgeInfo(post);
          const BadgeIcon = badge.icon;
          const excerpt = getCleanExcerpt(post);

          return (
            <Link
              key={post.id}
              href={getPostHref(post)}
              className="group block h-full focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#106249] dark:focus-visible:ring-[#88E3B9] rounded-2xl"
            >
              <article
                className={
                  isIngredient
                    ? "sd-article h-full flex flex-col bg-[#FFFEFA] dark:bg-[#14231E] rounded-2xl border border-[#DCE5DC] dark:border-[#314A40] overflow-hidden transition-all duration-150 hover:border-[#106249]/60 dark:hover:border-[#88E3B9]/50 hover:-translate-y-0.5 motion-reduce:transform-none"
                    : "h-full flex flex-col bg-white dark:bg-[#0D1217] rounded-2xl border border-slate-200/85 dark:border-slate-800/80 overflow-hidden transition-all duration-300 hover:border-emerald-600/50 dark:hover:border-emerald-500/50 hover:shadow-xl hover:shadow-slate-900/5 dark:hover:shadow-black/40 hover:-translate-y-1 active:scale-[0.99]"
                }
              >
                {/* Media Container */}
                <div
                  className={
                    isIngredient
                      ? "relative w-full aspect-[16/9] bg-[#EAF4EE] dark:bg-[#183127] overflow-hidden shrink-0"
                      : "relative w-full aspect-[16/10] bg-gradient-to-b from-slate-100/90 via-slate-50 to-slate-100/40 dark:from-slate-900 dark:via-slate-900/70 dark:to-slate-950 overflow-hidden shrink-0"
                  }
                >
                  {imageSrc ? (
                    <>
                      <Image
                        src={imageSrc}
                        alt={post.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
                        sizes="(max-width: 520px) 100vw, (max-width: 820px) 50vw, 33vw"
                        unoptimized={
                          imageSrc.startsWith("http") ||
                          imageSrc.startsWith("/images/")
                        }
                      />
                    </>
                  ) : isIngredient ? (
                    <div
                      aria-hidden="true"
                      className="w-full h-full flex items-center justify-center text-[#106249]/35 dark:text-[#88E3B9]/30"
                    >
                      <Leaf className="w-8 h-8" strokeWidth={1.5} />
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-emerald-950/10 via-slate-100 to-slate-200/50 dark:from-emerald-950/30 dark:via-slate-900 dark:to-[#0A0E13]">
                      <div className="w-10 h-10 rounded-xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-xs border border-emerald-500/20 flex items-center justify-center text-emerald-700 dark:text-emerald-400 mb-2 shadow-2xs">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tracking-wide uppercase">
                        {post.category?.name || "Supplement Dossier"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Content Body */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="mb-2">
                      {isIngredient ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase text-[#106249] dark:text-[#88E3B9]">
                          <Leaf className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{badge.label}</span>
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold tracking-wide uppercase border ${badge.badgeClass}`}
                        >
                          <BadgeIcon
                            className={`w-3 h-3 ${badge.iconClass} shrink-0`}
                          />
                          <span>{badge.label}</span>
                        </span>
                      )}
                    </div>

                    <h4
                      className={
                        isIngredient
                          ? "text-[16px] font-bold tracking-tight text-[#142F27] dark:text-[#EFF9F3] group-hover:text-[#08634B] dark:group-hover:text-[#88E3B9] transition-colors leading-snug line-clamp-2 mb-2"
                          : "text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug line-clamp-2 mb-2"
                      }
                    >
                      {post.title}
                    </h4>

                    <p
                      className={
                        isIngredient
                          ? "text-[13.5px] text-[#52685E] dark:text-[#B3CABE] line-clamp-2 leading-relaxed font-normal mb-4"
                          : "text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed font-normal mb-4"
                      }
                    >
                      {excerpt}
                    </p>
                  </div>

                  <div
                    className={
                      isIngredient
                        ? "pt-3 border-t border-[#DCE5DC] dark:border-[#314A40] flex items-center justify-between text-xs text-[#52685E] dark:text-[#B3CABE] gap-2 mt-auto"
                        : "pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2 mt-auto"
                    }
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      {post.publishedAt && (
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Calendar className="w-3.5 h-3.5 opacity-70 shrink-0" aria-hidden="true" />
                          <time
                            dateTime={new Date(post.publishedAt).toISOString()}
                          >
                            {format(new Date(post.publishedAt), "MMM d, yyyy")}
                          </time>
                        </span>
                      )}
                      <span className="opacity-40" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 opacity-70 shrink-0" aria-hidden="true" />
                        <span>{post.readTimeMinutes || 5} min</span>
                      </span>
                    </div>

                    <div
                      className={
                        isIngredient
                          ? "inline-flex items-center gap-1 text-xs font-semibold text-[#08634B] dark:text-[#88E3B9] shrink-0"
                          : "inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 shrink-0"
                      }
                    >
                      <span>Read</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </article>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

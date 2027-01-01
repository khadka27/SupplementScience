import DOMPurify from "isomorphic-dompurify";
import { prepareContent } from "@/lib/content-processor";

export interface IngredientTocItem {
  id: string;
  text: string;
  level: number;
}

export interface IngredientCitationDiagnostic {
  text: string;
  reason: string;
}

export interface ProcessedIngredientContent {
  html: string;
  tocHeadings: IngredientTocItem[];
  faqSchema: Record<string, any> | null;
  referenceCount: number;
  normalizedCitationCount: number;
  ambiguousCitations: IngredientCitationDiagnostic[];
}

export function usesEditorialArticleLayout(post: {
  postType?: string | null;
  category?: { slug?: string | null } | null;
}): boolean {
  const postType = post.postType?.toLowerCase();
  const categorySlug = post.category?.slug?.toLowerCase();
  return (
    postType === "ingredient" ||
    categorySlug === "ingredients" ||
    postType === "arthritis" ||
    categorySlug === "arthritis"
  );
}

const PREVIEW_SANDBOX_HOST_SUFFIX = ".web-sandbox.oaiusercontent.com";
const PREVIEW_SANDBOX_HOST_EXACT = "web-sandbox.oaiusercontent.com";

const EXTERNAL_ARROW_SVG =
  '<svg class="sd-ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';

const CITATION_STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "review",
  "safety",
  "study",
  "trial",
  "trials",
  "et",
  "al",
  "see",
  "ref",
  "source",
  "sources",
]);

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function isPreviewSandboxUrl(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  return (
    host === PREVIEW_SANDBOX_HOST_EXACT ||
    host.endsWith(PREVIEW_SANDBOX_HOST_SUFFIX)
  );
}

function isExternalHref(href: string): boolean {
  if (!/^https?:\/\//i.test(href)) return false;
  try {
    const u = new URL(href);
    const host = u.hostname.toLowerCase();
    return host !== "supplementdecoded.com" && host !== "www.supplementdecoded.com";
  } catch {
    return false;
  }
}

function extractIdentityTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !CITATION_STOP_WORDS.has(t));
}

function citationMatchesTarget(
  citationText: string,
  targetOrdinal: number,
  targetText: string,
  targetUrl: string,
): boolean {
  const trimmed = citationText.trim();
  if (!trimmed) return false;

  // Allow numeric citations like "1", "[1]", "(1)" matching the exact ordinal
  const numericMatch = trimmed.match(/^[\[(]?(\d+)[\])]?$/);
  if (numericMatch) {
    return Number.parseInt(numericMatch[1], 10) === targetOrdinal;
  }

  const citeTokens = extractIdentityTokens(trimmed);
  if (citeTokens.length === 0) return false;

  const haystack = `${targetText} ${targetUrl}`.toLowerCase();
  const matchedTokens = citeTokens.filter((token) => haystack.includes(token));

  // Require at least one non-year author/org identity token match if non-year tokens exist
  const nonYearCiteTokens = citeTokens.filter((t) => !/^\d{4}$/.test(t));
  const matchedNonYear = nonYearCiteTokens.filter((t) => haystack.includes(t));

  if (nonYearCiteTokens.length > 0) {
    return matchedNonYear.length > 0;
  }
  return matchedTokens.length > 0;
}

function getNextNonEmptyElementSibling(el: Element): Element | null {
  let curr = el.nextElementSibling;
  while (curr) {
    const isBlankP =
      curr.tagName.toLowerCase() === "p" &&
      (curr.textContent || "").trim() === "" &&
      curr.querySelectorAll("img, video, iframe, svg, table").length === 0;
    if (!isBlankP) return curr;
    curr = curr.nextElementSibling;
  }
  return null;
}

function findFirstMeaningfulChildNode(parent: Element): ChildNode | null {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === 3 && (node.textContent || "").trim() === "") {
      continue;
    }
    return node;
  }
  return null;
}

function findFirstTextNode(node: Node): Text | null {
  if (node.nodeType === 3) {
    if ((node.textContent || "").length > 0) return node as Text;
    return null;
  }
  for (const child of Array.from(node.childNodes)) {
    const found = findFirstTextNode(child);
    if (found) return found;
  }
  return null;
}

/**
 * Deterministic server-side HTML normalizer for /ingredients/[slug].
 * Uses DOMPurify's trusted DOM fragment parser (no raw HTML regex rewrites).
 */
export function processIngredientContent(
  rawHtml: string,
): ProcessedIngredientContent {
  if (!rawHtml || !rawHtml.trim()) {
    return {
      html: "",
      tocHeadings: [],
      faqSchema: null,
      referenceCount: 0,
      normalizedCitationCount: 0,
      ambiguousCitations: [],
    };
  }

  const prepared = prepareContent(rawHtml);
  const fragment = DOMPurify.sanitize(prepared, {
    RETURN_DOM_FRAGMENT: true,
    ADD_ATTR: ["target", "rel", "id", "data-width", "data-align"],
  }) as unknown as DocumentFragment;

  const doc = fragment.ownerDocument;
  const usedIds = new Set<string>();

  // Seed with existing IDs outside headings (headings are reconciled below)
  for (const el of Array.from(fragment.querySelectorAll("[id]"))) {
    const tag = el.tagName.toLowerCase();
    if (tag !== "h2" && tag !== "h3") {
      const id = el.getAttribute("id");
      if (id) usedIds.add(id);
    }
  }

  const claimUniqueId = (base: string, fallback: string): string => {
    const seed = base || fallback;
    let candidate = seed;
    let suffix = 2;
    while (usedIds.has(candidate)) {
      candidate = `${seed}-${suffix}`;
      suffix++;
    }
    usedIds.add(candidate);
    return candidate;
  };

  // 1. Heading IDs, decorative glued ordinals ("01Stress", "02Anxiety"), and TOC outline
  const tocHeadings: IngredientTocItem[] = [];
  let headingCounter = 0;
  let sawDecorativeZeroPaddedUnderH2 = false;

  for (const heading of Array.from(fragment.querySelectorAll("h2, h3"))) {
    const tag = heading.tagName.toLowerCase();
    const level = tag === "h2" ? 2 : 3;
    const rawText = (heading.textContent || "").replace(/\s+/g, " ").trim();
    const existingId = (heading.getAttribute("id") || "").trim();

    if (level === 2) {
      sawDecorativeZeroPaddedUnderH2 = false;
    }

    if (!rawText) continue;

    // Detect decorative glued 2-digit ordinal at start of H3 (e.g. "01Stress...", "02Anxiety...")
    // Never strips spaced numbers ("5 Benefits", "2025 Review") or alphanumeric terms ("B12").
    const ordinalMatch =
      level === 3
        ? rawText.match(
            sawDecorativeZeroPaddedUnderH2
              ? /^(0[1-9]|[1-9]\d)(?=[A-Z])/
              : /^(0[1-9])(?=[A-Z])/,
          )
        : null;

    if (ordinalMatch) {
      sawDecorativeZeroPaddedUnderH2 = true;
      const ordinal = ordinalMatch[1];
      const cleanText = rawText.slice(ordinal.length).trim();
      const legacySlug = existingId || slugifyHeading(rawText);
      const cleanSlug = claimUniqueId(
        slugifyHeading(cleanText),
        `heading-${headingCounter}`,
      );

      // Strip only the leading decorative digits from the first text node
      const firstText = findFirstTextNode(heading);
      if (firstText && firstText.textContent) {
        firstText.textContent = firstText.textContent.replace(
          new RegExp(`^\\s*${ordinal}`),
          "",
        );
      }

      // Preserve legacy numbered hash compatibility if distinct
      if (legacySlug && legacySlug !== cleanSlug && !usedIds.has(legacySlug)) {
        usedIds.add(legacySlug);
        const anchorSpan = doc.createElement("span");
        anchorSpan.setAttribute("id", legacySlug);
        anchorSpan.setAttribute("class", "sd-legacy-anchor");
        anchorSpan.setAttribute("aria-hidden", "true");
        heading.parentNode?.insertBefore(anchorSpan, heading);
      }

      // Wrap remaining content inside .sd-heading-text and prepend decorative .sd-heading-ordinal
      const textWrap = doc.createElement("span");
      textWrap.setAttribute("class", "sd-heading-text");
      while (heading.firstChild) {
        textWrap.appendChild(heading.firstChild);
      }

      const ordinalSpan = doc.createElement("span");
      ordinalSpan.setAttribute("class", "sd-heading-ordinal");
      ordinalSpan.setAttribute("aria-hidden", "true");
      ordinalSpan.textContent = ordinal;

      heading.appendChild(ordinalSpan);
      heading.appendChild(textWrap);
      heading.setAttribute("id", cleanSlug);
      heading.classList.add("sd-numbered-h3");

      tocHeadings.push({ id: cleanSlug, text: cleanText, level });
      headingCounter++;
      continue;
    }

    const finalId =
      existingId && !usedIds.has(existingId)
        ? (usedIds.add(existingId), existingId)
        : claimUniqueId(slugifyHeading(rawText), `heading-${headingCounter}`);

    heading.setAttribute("id", finalId);
    tocHeadings.push({ id: finalId, text: rawText, level });
    headingCounter++;
  }

  // 2. Identify and structure the Sources / References bibliography block
  interface RefEntry {
    id: string;
    ordinal: number;
    text: string;
    url: string;
  }

  const refMap = new Map<string, RefEntry>();
  let sourcesBlockEl: Element | null = null;
  let referenceCount = 0;

  for (const h2 of Array.from(fragment.querySelectorAll("h2"))) {
    const label = (h2.textContent || "").replace(/\s+/g, " ").trim();
    if (!/^(sources|references)$/i.test(label)) continue;

    const nextEl = getNextNonEmptyElementSibling(h2);
    if (!nextEl || nextEl.tagName.toLowerCase() !== "ol") continue;

    const listItems = Array.from(nextEl.children).filter(
      (child) =>
        child.tagName.toLowerCase() === "li" &&
        (child.textContent || "").trim().length > 0,
    );
    if (listItems.length === 0) continue;

    referenceCount = listItems.length;

    const section = doc.createElement("section");
    section.setAttribute("class", "sd-sources-block");
    if (h2.id) {
      section.setAttribute("aria-labelledby", h2.id);
    }

    const headerRow = doc.createElement("div");
    headerRow.setAttribute("class", "sd-sources-header");

    // Insert section right where h2 sits
    h2.parentNode?.insertBefore(section, h2);
    headerRow.appendChild(h2);

    const countBadge = doc.createElement("span");
    countBadge.setAttribute("class", "sd-sources-count");
    countBadge.textContent = `${referenceCount} ${
      referenceCount === 1 ? "reference" : "references"
    }`;
    headerRow.appendChild(countBadge);

    section.appendChild(headerRow);
    nextEl.classList.add("sd-sources-list");
    section.appendChild(nextEl);
    sourcesBlockEl = section;

    // Respect <ol start="N"> if authored
    const startAttr = Number.parseInt(nextEl.getAttribute("start") || "1", 10);
    const baseStart = Number.isNaN(startAttr) || startAttr < 1 ? 1 : startAttr;

    listItems.forEach((li, idx) => {
      const ordinal = baseStart + idx;
      const existingLiId = (li.getAttribute("id") || "").trim();
      const targetId =
        existingLiId || claimUniqueId(`ref${ordinal}`, `ref-${ordinal}`);

      li.setAttribute("id", targetId);
      li.classList.add("sd-source-item");

      const firstAnchor = li.querySelector("a[href]");
      const refUrl = firstAnchor?.getAttribute("href") || "";
      const refText = (li.textContent || "").replace(/\s+/g, " ").trim();

      refMap.set(targetId.toLowerCase(), {
        id: targetId,
        ordinal,
        text: refText,
        url: refUrl,
      });

      // Format title anchor + trailing metadata sibling nodes without splitting titles
      const nonEmptyElementChildren = Array.from(li.children);
      const contentHost =
        nonEmptyElementChildren.length === 1 &&
        nonEmptyElementChildren[0].tagName.toLowerCase() === "p"
          ? nonEmptyElementChildren[0]
          : li;

      const firstNode = findFirstMeaningfulChildNode(contentHost);
      if (
        firstNode &&
        firstNode.nodeType === 1 &&
        (firstNode as Element).tagName.toLowerCase() === "a"
      ) {
        const titleAnchor = firstNode as Element;
        titleAnchor.classList.add("sd-source-title");

        // Trim trailing spaces inside title text nodes so underline ends cleanly
        const trailingText = titleAnchor.lastChild;
        if (trailingText && trailingText.nodeType === 3 && trailingText.textContent) {
          trailingText.textContent = trailingText.textContent.replace(/\s+$/, "");
        } else {
          const allDeepNodes = Array.from(titleAnchor.querySelectorAll("*"));
          const lastInner = allDeepNodes[allDeepNodes.length - 1];
          if (
            lastInner?.lastChild &&
            lastInner.lastChild.nodeType === 3 &&
            lastInner.lastChild.textContent
          ) {
            lastInner.lastChild.textContent =
              lastInner.lastChild.textContent.replace(/\s+$/, "");
          }
        }

        const href = titleAnchor.getAttribute("href") || "";
        if (isExternalHref(href)) {
          titleAnchor.setAttribute("target", "_blank");
          titleAnchor.setAttribute("rel", "noopener noreferrer");
          if (!titleAnchor.querySelector(".sd-ext-icon")) {
            const iconWrap = doc.createElement("span");
            iconWrap.innerHTML = EXTERNAL_ARROW_SVG;
            if (iconWrap.firstChild) {
              titleAnchor.appendChild(iconWrap.firstChild);
            }
          }
        }

        // Collect trailing sibling nodes after the leading title anchor
        const trailingNodes: ChildNode[] = [];
        let cursor = titleAnchor.nextSibling;
        while (cursor) {
          const next = cursor.nextSibling;
          trailingNodes.push(cursor);
          cursor = next;
        }

        const hasMeaningfulTrailing = trailingNodes.some(
          (n) => (n.textContent || "").trim().length > 0 || n.nodeType === 1,
        );

        if (hasMeaningfulTrailing) {
          const metaSpan = doc.createElement("span");
          metaSpan.setAttribute("class", "sd-source-meta");
          let trimmedLeading = false;
          for (const node of trailingNodes) {
            if (!trimmedLeading && node.nodeType === 3 && node.textContent) {
              node.textContent = node.textContent.replace(/^\s+/, "");
              trimmedLeading = true;
            }
            metaSpan.appendChild(node);
          }
          contentHost.appendChild(metaSpan);
        }
      }

      // Wrap li body in .sd-source-body and prepend .sd-source-num
      const bodyDiv = doc.createElement("div");
      bodyDiv.setAttribute("class", "sd-source-body");
      while (li.firstChild) {
        bodyDiv.appendChild(li.firstChild);
      }

      const numSpan = doc.createElement("span");
      numSpan.setAttribute("class", "sd-source-num");
      numSpan.setAttribute("aria-hidden", "true");
      numSpan.textContent = String(ordinal).padStart(2, "0");

      li.appendChild(numSpan);
      li.appendChild(bodyDiv);
    });

    break;
  }

  // 3. Deterministic normalization of confirmed preview-sandbox inline citations
  let normalizedCitationCount = 0;
  const ambiguousCitations: IngredientCitationDiagnostic[] = [];

  for (const anchor of Array.from(fragment.querySelectorAll("a[href]"))) {
    if (sourcesBlockEl && sourcesBlockEl.contains(anchor)) continue;

    const rawHref = (anchor.getAttribute("href") || "").trim();
    if (!/^https?:\/\//i.test(rawHref)) continue;

    let parsed: URL;
    try {
      parsed = new URL(rawHref);
    } catch {
      continue;
    }

    if (!isPreviewSandboxUrl(parsed)) continue;

    const citeText = (anchor.textContent || "").replace(/\s+/g, " ").trim();
    const hashMatch = parsed.hash.match(/^#(ref\d+)$/i);

    if (!hashMatch) {
      ambiguousCitations.push({
        text: citeText || "(empty)",
        reason: "Preview sandbox URL without exact #refN fragment",
      });
      continue;
    }

    const refKey = hashMatch[1].toLowerCase();
    const target = refMap.get(refKey);
    if (!target) {
      ambiguousCitations.push({
        text: citeText || "(empty)",
        reason: `Preview sandbox fragment #${refKey} has no matching reference target`,
      });
      continue;
    }

    if (
      !citationMatchesTarget(citeText, target.ordinal, target.text, target.url)
    ) {
      ambiguousCitations.push({
        text: citeText || "(empty)",
        reason: `Citation label does not match verified identity of #${target.id}`,
      });
      continue;
    }

    // Verified match: normalize to native in-page anchor
    anchor.setAttribute("href", `#${target.id}`);
    anchor.removeAttribute("target");
    anchor.removeAttribute("rel");
    anchor.classList.add("sd-inline-cite");
    normalizedCitationCount++;
  }

  // 4. Extract visible FAQPage schema from parsed DOM
  const faqs: Array<{ question: string; answer: string }> = [];
  for (const h2 of Array.from(fragment.querySelectorAll("h2"))) {
    const titleText = (h2.textContent || "").trim();
    if (!/(frequently asked questions|common questions|\bfaq\b)/i.test(titleText)) {
      continue;
    }

    let cursor = h2.nextElementSibling;
    while (cursor && cursor.tagName.toLowerCase() !== "h2") {
      const tag = cursor.tagName.toLowerCase();

      if (tag === "h3" || tag === "h4") {
        const question = (cursor.textContent || "").replace(/\s+/g, " ").trim();
        const answers: string[] = [];
        let ansEl = cursor.nextElementSibling;
        while (ansEl && ansEl.tagName.toLowerCase() === "p") {
          const txt = (ansEl.textContent || "").replace(/\s+/g, " ").trim();
          if (txt) answers.push(txt);
          ansEl = ansEl.nextElementSibling;
        }
        if (question && answers.length > 0) {
          faqs.push({ question, answer: answers.join(" ") });
        }
      } else if (tag === "details") {
        const summary = cursor.querySelector("summary");
        if (summary) {
          const question = (summary.textContent || "").replace(/\s+/g, " ").trim();
          const clone = cursor.cloneNode(true) as Element;
          clone.querySelector("summary")?.remove();
          const answer = (clone.textContent || "").replace(/\s+/g, " ").trim();
          if (question && answer) {
            faqs.push({ question, answer });
          }
        }
      }

      cursor = cursor.nextElementSibling;
    }
  }

  const faqSchema =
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

  // 5. Wrap bare tables in .tableWrapper so wide tables scroll locally without overflowing mobile layouts
  for (const table of Array.from(fragment.querySelectorAll("table"))) {
    const parent = table.parentElement;
    if (parent && parent.classList.contains("tableWrapper")) continue;
    const wrapper = doc.createElement("div");
    wrapper.setAttribute("class", "tableWrapper");
    table.parentNode?.insertBefore(wrapper, table);
    wrapper.appendChild(table);
  }

  const container = doc.createElement("div");
  container.appendChild(fragment);

  return {
    html: container.innerHTML,
    tocHeadings,
    faqSchema,
    referenceCount,
    normalizedCitationCount,
    ambiguousCitations,
  };
}

import assert from "node:assert/strict";
import DOMPurify from "isomorphic-dompurify";
import prisma from "../lib/prisma";
import {
  processIngredientContent,
  usesEditorialArticleLayout,
} from "../lib/ingredient-content";

function parseHtml(html: string): DocumentFragment {
  return DOMPurify.sanitize(html, {
    RETURN_DOM_FRAGMENT: true,
    ADD_ATTR: ["target", "rel", "id", "class", "aria-hidden", "aria-labelledby"],
  }) as unknown as DocumentFragment;
}

async function runTests() {
  let passed = 0;
  const test = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  };

  // 1. Live DB fixture test: Ashwagandha
  await test("Ashwagandha DB fixture: 9 inline citations -> 4 unique local targets, external links intact", async () => {
    const post = await prisma.post.findFirst({
      where: { slug: "ashwagandha" },
      select: { content: true },
    });
    assert.ok(post?.content, "Ashwagandha post should exist in DB");

    const result = processIngredientContent(post.content);
    const frag = parseHtml(result.html);

    assert.equal(result.referenceCount, 4, "Should find 4 bibliography references");
    assert.equal(result.normalizedCitationCount, 9, "All 9 inline citations should normalize");
    assert.equal(result.ambiguousCitations.length, 0, "No ambiguous citations on fixture");
    assert.ok(
      !result.html.includes("web-sandbox.oaiusercontent.com"),
      "No preview sandbox URLs should remain in rendered HTML",
    );

    const expectedRefs = [
      { id: "ref1", url: "https://www.nccih.nih.gov/health/ashwagandha/" },
      { id: "ref2", url: "https://pubmed.ncbi.nlm.nih.gov/23439798/" },
      { id: "ref3", url: "https://pubmed.ncbi.nlm.nih.gov/25405876/" },
      { id: "ref4", url: "https://pubmed.ncbi.nlm.nih.gov/37982556/" },
    ];

    for (const ref of expectedRefs) {
      const targets = frag.querySelectorAll(`[id="${ref.id}"]`);
      assert.equal(targets.length, 1, `Target #${ref.id} must exist exactly once`);
      const pubLink = targets[0].querySelector("a.sd-source-title");
      assert.equal(
        pubLink?.getAttribute("href"),
        ref.url,
        `#${ref.id} must preserve publication destination ${ref.url}`,
      );
      const meta = targets[0].querySelector(".sd-source-meta");
      assert.ok(
        meta && (meta.textContent || "").trim().length > 0,
        `#${ref.id} must separate trailing author/org metadata`,
      );
    }

    // Verify all 9 inline citation mappings by label
    const inlineCites = Array.from(frag.querySelectorAll("a.sd-inline-cite"));
    assert.equal(inlineCites.length, 9, "Expected 9 normalized inline citations");
    for (const a of inlineCites) {
      const txt = (a.textContent || "").trim();
      const href = a.getAttribute("href");
      assert.equal(a.getAttribute("target"), null, "Inline jump must not set target=_blank");
      if (/nccih/i.test(txt)) assert.equal(href, "#ref1");
      else if (/chandrasekhar/i.test(txt)) assert.equal(href, "#ref2");
      else if (/pratte/i.test(txt)) assert.equal(href, "#ref3");
      else if (/casiano-manzano/i.test(txt)) assert.equal(href, "#ref4");
      else assert.fail(`Unexpected inline citation: ${txt}`);
    }

    // Verify decorative 01/02 ordinals separated from TOC & clean IDs, preserving legacy hash
    const stressToc = result.tocHeadings.find((h) => h.text.startsWith("Stress and Cortisol"));
    assert.ok(stressToc, "TOC should have clean Stress and Cortisol heading without 01");
    assert.ok(
      !stressToc.id.startsWith("01"),
      "Clean H3 ID should not start with decorative 01",
    );
    assert.ok(
      frag.querySelector('[id^="01stress"]'),
      "Legacy numbered anchor should be preserved for inbound links",
    );

    // Verify Sources H2 keeps id="sources" and count is outside H2
    const sourcesH2 = frag.querySelector("h2#sources");
    assert.ok(sourcesH2, 'H2 must preserve id="sources"');
    assert.equal((sourcesH2.textContent || "").trim(), "Sources");
    const countEl = frag.querySelector(".sd-sources-count");
    assert.equal((countEl?.textContent || "").trim(), "4 references");
  });

  // 2. Unknown / mismatched preview citation stays unchanged & is flagged
  await test("Unknown or mismatched preview citation is left unchanged and reported", () => {
    const html = `
      <p>See <a href="https://foo.web-sandbox.oaiusercontent.com/?x=1#ref9">Unknown, 2024</a> and
         <a href="https://foo.web-sandbox.oaiusercontent.com/?x=1#ref1">UnrelatedAuthor, 2021</a>.</p>
      <h2>Sources</h2>
      <ol><li><p><a href="https://www.nccih.nih.gov/health/ashwagandha/">Ashwagandha Fact Sheet</a> NCCIH</p></li></ol>
    `;
    const res = processIngredientContent(html);
    assert.equal(res.normalizedCitationCount, 0);
    assert.equal(res.ambiguousCitations.length, 2);
    assert.ok(res.html.includes("foo.web-sandbox.oaiusercontent.com"));
  });

  // 3. Pre-existing IDs on reference items are preserved
  await test("Pre-existing IDs on reference items are preserved", () => {
    const html = `
      <p>Test</p>
      <h2>Sources</h2>
      <ol><li id="custom-ref-a"><p><a href="https://pubmed.ncbi.nlm.nih.gov/123/">Study Title</a> Author A · 2023</p></li></ol>
    `;
    const res = processIngredientContent(html);
    const frag = parseHtml(res.html);
    assert.ok(frag.querySelector('li#custom-ref-a'), "Existing li id must be preserved");
    assert.equal(frag.querySelectorAll('[id="ref1"]').length, 0);
  });

  // 4. Missing author / combined single-link citation
  await test("Missing author & combined single-link citation are preserved without splitting", () => {
    const html = `
      <h2>Sources</h2>
      <ol>
        <li><p><a href="https://example.org/study">Double-Blind, Placebo-Controlled Study (Phase II) — Smith et al., 2022</a></p></li>
      </ol>
    `;
    const res = processIngredientContent(html);
    const frag = parseHtml(res.html);
    const titleLink = frag.querySelector("a.sd-source-title");
    assert.equal(
      (titleLink?.textContent || "").trim(),
      "Double-Blind, Placebo-Controlled Study (Phase II) — Smith et al., 2022",
    );
    assert.equal(frag.querySelectorAll(".sd-source-meta").length, 0);
  });

  // 5. Titles with commas, parentheses, and hyphens are never split
  await test("Titles with commas, parentheses, and hyphens are never split", () => {
    const html = `
      <h2>Sources</h2>
      <ol>
        <li><p><a href="https://pubmed.ncbi.nlm.nih.gov/25405876/">An Alternative Treatment for Anxiety: A Systematic Review of Human Trial Results (Withania somnifera), Part I-B</a> Pratte MA et al. · 2014</p></li>
      </ol>
    `;
    const res = processIngredientContent(html);
    const frag = parseHtml(res.html);
    const titleLink = frag.querySelector("a.sd-source-title");
    const meta = frag.querySelector(".sd-source-meta");
    assert.equal(
      (titleLink?.textContent || "").trim(),
      "An Alternative Treatment for Anxiety: A Systematic Review of Human Trial Results (Withania somnifera), Part I-B",
    );
    assert.equal((meta?.textContent || "").trim(), "Pratte MA et al. · 2014");
  });

  // 6. No references section
  await test("Article with no references renders cleanly with 0 references", () => {
    const html = `<h2>Overview</h2><p>Simple paragraph with no sources block.</p>`;
    const res = processIngredientContent(html);
    assert.equal(res.referenceCount, 0);
    assert.equal(res.normalizedCitationCount, 0);
    assert.ok(res.html.includes("Simple paragraph"));
  });

  // 7. Ordinary external link with #ref1 fragment is NEVER rewritten
  await test("Ordinary external link with #ref1 fragment is never rewritten", () => {
    const html = `
      <p>Read <a href="https://ods.od.nih.gov/factsheets/Ashwagandha-HealthProfessional/#ref1">NIH ODS Fact Sheet</a>.</p>
      <h2>Sources</h2>
      <ol><li><p><a href="https://www.nccih.nih.gov/health/ashwagandha/">NIH ODS Fact Sheet</a> NIH</p></li></ol>
    `;
    const res = processIngredientContent(html);
    const frag = parseHtml(res.html);
    const extLink = frag.querySelector('a[href^="https://ods.od.nih.gov"]');
    assert.ok(extLink, "Ordinary external link with #ref1 must stay external");
    assert.equal(res.normalizedCitationCount, 0);
  });

  // 8. Editorial layout routing covers ingredients and arthritis, leaves other categories unchanged
  await test("usesEditorialArticleLayout enables ingredients and arthritis only", () => {
    assert.equal(usesEditorialArticleLayout({ postType: "ingredient" }), true);
    assert.equal(usesEditorialArticleLayout({ category: { slug: "ingredients" } }), true);
    assert.equal(usesEditorialArticleLayout({ postType: "blog", category: { slug: "arthritis" } }), true);
    assert.equal(usesEditorialArticleLayout({ postType: "arthritis" }), true);
    assert.equal(usesEditorialArticleLayout({ postType: "blog", category: { slug: "supplement-safety" } }), false);
    assert.equal(usesEditorialArticleLayout({ postType: "guide", category: { slug: "guides" } }), false);
  });

  // 9. Bare tables are wrapped once in .tableWrapper for safe mobile scrolling
  await test("Bare tables are wrapped once in .tableWrapper", () => {
    const html = `<table><tbody><tr><td>Cell</td></tr></tbody></table><div class="tableWrapper"><table><tbody><tr><td>Already wrapped</td></tr></tbody></table></div>`;
    const res = processIngredientContent(html);
    const frag = parseHtml(res.html);
    assert.equal(frag.querySelectorAll(".tableWrapper").length, 2);
    assert.equal(frag.querySelectorAll(".tableWrapper > table").length, 2);
    assert.equal(frag.querySelectorAll(".tableWrapper .tableWrapper").length, 0);
  });

  console.log(`\nAll ${passed} tests passed!`);
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("TEST FAILED:", err);
    process.exit(1);
  });

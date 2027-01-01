import assert from "node:assert/strict";
import prisma from "../lib/prisma";
import {
  filterAndSortCategories,
  formatGuideCount,
  formatTopicCount,
  isGeneratedCategoryFiller,
  resolveCategoryDescription,
  resolveCategoryVisual,
  toCategoryDirectoryItem,
  type CategoryDirectoryItem,
} from "../lib/category-directory";

async function runTests() {
  let passed = 0;
  const test = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed++;
    console.log(`PASS: ${name}`);
  };

  // 1. Live DB fixture test
  await test("Live DB categories preserve authored copy, omit seed filler, and keep real slugs", async () => {
    const dbCategories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { posts: { where: { status: "PUBLISHED" } } } } },
    });

    assert.ok(dbCategories.length >= 10, "Expected at least 10 categories in DB");

    const items = dbCategories.map((c) =>
      toCategoryDirectoryItem({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        metaDescription: c.metaDescription,
        isHub: c.isHub,
        guideCount: c._count.posts,
      }),
    );

    const heart = items.find((i) => i.slug === "heart-health");
    assert.ok(heart, "Heart & Brain Health should exist with slug heart-health");
    assert.equal(heart.href, "/category/heart-health");
    assert.equal(heart.iconKey, "heart-health");
    assert.equal(heart.tone, "rose");
    assert.equal(heart.description, null, "Seed filler description should be omitted");
    assert.equal(heart.hasGeneratedFillerDescription, true);

    const bone = items.find((i) => i.slug === "bone-health");
    assert.ok(bone, "Bone Health should exist");
    assert.ok(bone.description?.includes("calcium"), "Bone Health authored description preserved");
    assert.equal(bone.hasGeneratedFillerDescription, false);

    const joint = items.find((i) => i.slug === "joint-pain");
    assert.ok(joint?.description?.includes("glucosamine"), "Joint Pain authored description preserved");

    const arthritis = items.find((i) => i.slug === "arthritis");
    assert.ok(arthritis?.description?.includes("arthritis supplements"), "Arthritis authored description preserved");
  });

  // 2. Search behavior ("heart and brain", "calcium", whitespace, casing, empty)
  await test("Search normalizes &/and, casing, whitespace, and searches descriptions", () => {
    const sample: CategoryDirectoryItem[] = [
      toCategoryDirectoryItem({
        id: "1",
        name: "Heart & Brain Health",
        slug: "heart-health",
        description: "Evidence-based clinical research and reviews for Heart & Brain Health.",
        isHub: false,
        guideCount: 2,
      }),
      toCategoryDirectoryItem({
        id: "2",
        name: "Bone Health",
        slug: "bone-health",
        description: "Supplements and nutrients for maintaining strong bones, including calcium, vitamin D, and magnesium.",
        isHub: false,
        guideCount: 3,
      }),
      toCategoryDirectoryItem({
        id: "3",
        name: "Arthritis",
        slug: "arthritis",
        description: "Evidence-based information about arthritis supplements, natural remedies, and treatment options.",
        isHub: false,
        guideCount: 1,
      }),
    ];

    const heartMatches = filterAndSortCategories(sample, "  heart   and   brain ", "name-asc");
    assert.equal(heartMatches.length, 1);
    assert.equal(heartMatches[0].slug, "heart-health");

    const ampMatches = filterAndSortCategories(sample, "HEART & BRAIN", "name-asc");
    assert.equal(ampMatches.length, 1);
    assert.equal(ampMatches[0].slug, "heart-health");

    const calciumMatches = filterAndSortCategories(sample, "calcium", "name-asc");
    assert.equal(calciumMatches.length, 1);
    assert.equal(calciumMatches[0].slug, "bone-health");

    const noMatches = filterAndSortCategories(sample, "xyz-nonexistent", "name-asc");
    assert.equal(noMatches.length, 0);

    // Seed filler should NOT match when omitted
    const fillerMatch = filterAndSortCategories(sample, "clinical research", "name-asc");
    assert.equal(fillerMatch.length, 0);
  });

  // 3. Sorting behavior (A-Z, Z-A, Most guides with alphabetical tie-breaking & null counts)
  await test("Sorting supports Name A-Z, Name Z-A, and Most guides with tie-breaking", () => {
    const sample: CategoryDirectoryItem[] = [
      toCategoryDirectoryItem({ id: "1", name: "Stress & Cortisol", slug: "stress-cortisol", description: null, isHub: false, guideCount: 1 }),
      toCategoryDirectoryItem({ id: "2", name: "Arthritis", slug: "arthritis", description: null, isHub: false, guideCount: 1 }),
      toCategoryDirectoryItem({ id: "3", name: "Bone Health", slug: "bone-health", description: null, isHub: false, guideCount: 3 }),
      toCategoryDirectoryItem({ id: "4", name: "Cognitive Health", slug: "cognitive-health", description: null, isHub: false, guideCount: 3 }),
      toCategoryDirectoryItem({ id: "5", name: "Unknown Topic", slug: "unknown-topic", description: null, isHub: false, guideCount: null }),
    ];

    const asc = filterAndSortCategories(sample, "", "name-asc").map((c) => c.name);
    assert.deepEqual(asc, [
      "Arthritis",
      "Bone Health",
      "Cognitive Health",
      "Stress & Cortisol",
      "Unknown Topic",
    ]);

    const desc = filterAndSortCategories(sample, "", "name-desc").map((c) => c.name);
    assert.deepEqual(desc, [
      "Unknown Topic",
      "Stress & Cortisol",
      "Cognitive Health",
      "Bone Health",
      "Arthritis",
    ]);

    const most = filterAndSortCategories(sample, "", "most-guides").map((c) => c.name);
    assert.deepEqual(most, [
      "Bone Health",
      "Cognitive Health",
      "Arthritis",
      "Stress & Cortisol",
      "Unknown Topic",
    ]);
  });

  // 4. Pluralization & live topic counts
  await test("Locale-aware pluralization handles 0, 1, and larger guide/topic counts", () => {
    assert.equal(formatGuideCount(0), "0 guides");
    assert.equal(formatGuideCount(1), "1 guide");
    assert.equal(formatGuideCount(2), "2 guides");
    assert.equal(formatGuideCount(1250), "1,250 guides");

    assert.equal(formatTopicCount(10, 10, false), "10 topics");
    assert.equal(formatTopicCount(1, 1, false), "1 topic");
    assert.equal(formatTopicCount(1, 10, true), "Showing 1 of 10 topics");
    assert.equal(formatTopicCount(0, 10, true), "Showing 0 of 10 topics");
  });

  // 5. Fallback icons & untrusted icon ID rejection
  await test("Unknown slugs and untrusted icon IDs safely fall back to default book/leaf icon", () => {
    assert.deepEqual(resolveCategoryVisual("new-gut-health"), {
      iconKey: "default",
      tone: "sage",
    });
    assert.deepEqual(resolveCategoryVisual("new-gut-health", "<svg onload=alert(1)>"), {
      iconKey: "default",
      tone: "sage",
    });
    assert.deepEqual(resolveCategoryVisual("custom-slug", "heart-health"), {
      iconKey: "heart-health",
      tone: "rose",
    });
  });

  // 6. Oversized article pasted into description uses metaDescription safely
  await test("Oversized description falls back to plain-text metaDescription when available", () => {
    const longHtml = `<p>${"Long body text about bone density and clinical trials. ".repeat(15)}</p>`;
    const res = resolveCategoryDescription(
      longHtml,
      "Bone Health",
      "Concise bone health supplement research summary.",
    );
    assert.equal(res.text, "Concise bone health supplement research summary.");
    assert.equal(isGeneratedCategoryFiller("Evidence-based clinical research and reviews for Sleep & Relaxation.", "Sleep & Relaxation"), true);
  });

  // 7. Hub category routes to root slug, unavailable count stays null (not 0)
  await test("Hub category routes to /<slug> and missing count stays null", () => {
    const item = toCategoryDirectoryItem({
      id: "h1",
      name: "Bone Health",
      slug: "bone-health",
      description: "Authored text",
      isHub: true,
      guideCount: null,
    });
    assert.equal(item.href, "/bone-health");
    assert.equal(item.guideCount, null);
  });

  console.log(`\nAll ${passed} category directory tests passed!`);
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("TEST FAILED:", err);
    process.exit(1);
  });

# SupplementDecoded developer handoff, complete, verified live 2026-12-27

Hi, please treat this as the current complete list. It replaces the 2026-12-21 handoff, the 2026-12-24 packet, and all addendums. Every status below was checked live on 2026-12-27 in source HTML, HTTP status, or public DNS. No existing article URL changes, please.

## Priority and dates

- **By Monday 2026-12-28:** Priority A items 1 to 10. These decide the 2026-12-30 AdSense early gate. Several are small template or copy fixes, please do those first if time is tight: /blog link, social links, omega link, footer and About/Contact claims, title suffix.
- **By Wednesday 2027-01-06:** Kit DNS, once we supply the exact Kit records.
- **By Sunday 2027-01-10:** everything else, for the planned 2027-01-13 AdSense application.
- ads.txt waits for the AdSense publisher ID. No placeholder.
- We re-verify live on 2026-12-29. Please reply confirming receipt and which Priority A items will realistically land by 2026-12-28.

## Status of the last handoff, checked 2026-12-27

| Last handoff item | Status 2026-12-27 | Evidence |
|---|---|---|
| 1 Related block | Partial | Cards render in browser, but related links are not in source HTML on sampled articles, selection was recency only, only 3 render, View All links to /blog 404 |
| 2 About/Contact claims | Not done | About still: 100% Sponsor-Independent, Human RCT Evidence Only, 100% Peer-Reviewed Evidence. Contact still: 24-48h Editorial SLA, Same-day response, specialised desks |
| 3 Correction policy | Not done | /correction-policy and /corrections both 404 |
| 4 Cookie CMP | Not done | No consent banner or CMP markup in source |
| 5 FAQPage schema | Not done | Zero FAQPage on LeanBiome, Sculptique, Berberine despite visible FAQ |
| 6 Title suffix | Not done | Titles still end " \| SupplementDecoded" |
| 7 Omega space link | Not done | Homepage and /ingredients still link "/ingredients/omega 3 fatty acids" |
| 8 Privacy/terms | Not done | Privacy lacks EEA/UK/Switzerland consent and US state opt-out wording, never names Kit, dated 2026-10-26. Terms still claims graphics as site property unless otherwise stated, no takedown procedure found |
| 9 Kit | Partial | Article callout and footer link live. Public DNS: SPF is Cloudflare only, no Kit include. No DMARC record. DKIM cannot be checked without Kit selector records |
| 10 Pinterest claim | Not done | No p:domain_verify tag in head |
| 11 ads.txt | Waiting, expected | 404 until publisher ID exists |
| 12 Hubs CMS-editable | Not confirmed | /recalls, /blood-thinners, /blood-sugar, /memory live, editing route still undocumented |

Confirmed done earlier and still live, no duplicate work: trust advertising line on /editorial-independence and /medical-disclaimer, footer trust links, Kit article callout, /category/bone-health serves Bone Health page, /tag/undefined 404 and unlinked in samples, sitemap clean with real lastmod, robots.txt clean, topic hubs live, all 281 sitemap URLs return 200.

---

## Priority A, by 2026-12-28

### 1. Broken View All link to /blog
Evidence: sampled articles and /category/supplement-safety contain `href="/blog">View All`; GET /blog is 404.
Fix: point View All to the article's category page, for example /category/supplement-safety, or add a 301 from /blog to that category. Category target preferred.
Verify: `curl -s https://www.supplementdecoded.com/supplement-safety/leanbiome-review | grep -o 'href="/blog"'` returns nothing, and the View All target returns 200.

### 2. Footer social icons link to bare homepages
Evidence: source hrefs are https://instagram.com, https://twitter.com, https://youtube.com.
Fix: link YouTube to https://www.youtube.com/@SupplementDecodedReviews, Pinterest to https://www.pinterest.com/supplementdecoded/, Facebook to https://www.facebook.com/profile.php?id=61597154758070. Remove Instagram and X icons until those accounts exist. No bare-domain social links anywhere.
Verify: source contains the three real profile URLs and no `href="https://instagram.com"`, `href="https://twitter.com"`, or `href="https://youtube.com"`.

### 3. Related articles: relevance, count, server-rendered
Fix: render 4 to 6 related articles server-side in source HTML, same category first, then shared tags, ingredients, or topic cluster, recency only as fallback, exclude current article, title plus thumbnail, descriptive anchor text.
Verify: curl source of /supplement-safety/berberine-side-effects contains 4 to 6 related hrefs to blood sugar or berberine adjacent articles, not the three newest sitewide, each returning 200.

### 4. Sidebar and mobile table of contents server-rendered
Evidence: LeanBiome source has empty sidebar and mobile TOC shells filled by JavaScript; the inline Contents paragraph is the only crawler-visible TOC, so readers see two TOCs.
Fix: server-render sidebar and mobile TOC from body H2s, exact H2 wording, fragment links to rendered heading ids, collapsible on mobile. Once live, tell us: content team will then remove inline Contents from future articles. Do not strip inline Contents from existing articles in this task.
Verify: curl source of a recent article contains sidebar TOC link text and hrefs in HTML, not only in the JS payload, and every fragment matches an H2 id on the page.

### 5. About, Contact, footer, and expert claims made literally true
Evidence: About absolutes and Contact SLA above. Footer on every page: "100% privacy protected. No affiliate tracking.", "cited on every page", "Bi-Weekly" Evidence Digest. /guides and /category: "expert-verified library". /medical-expert-review and category titles such as "Arthritis Supplements | Expert Reviews" imply named experts, none are named.
Fix: company voice only, no invented experts. Suggested wording: evidence-led and source-cited, independent of sponsors, no affiliate commissions, we read every message and reply where we can, recall alerts by email with one-click unsubscribe. Remove 100%, Human RCT Evidence Only, SLA, same-day, specialised desk, expert-verified, Expert Reviews, bi-weekly, cited on every page. Rename /medical-expert-review heading and title to editorial review wording, URL unchanged.
Verify: grep of /about, /contact, /, /guides, /category source finds none of: `100% Sponsor`, `Human RCT Evidence Only`, `Editorial SLA`, `Same-day response`, `expert-verified`, `Expert Reviews`, `100% privacy`, `Bi-Weekly`.

### 6. Correction policy page
Fix: publish /correction-policy: how to report an error, what earns a visible correction note versus a silent fix, timeframe, contact route. Link from footer and /editorial-policy. Point correctionsPolicy schema at it. Add to sitemap.
Verify: /correction-policy returns 200, footer source links it, schema value matches.

### 7. FAQPage schema from visible FAQ
Fix: emit FAQPage JSON-LD in article template from the visible FAQ section only, question and answer text exactly as shown. Article author stays Organization.
Verify: curl source of an article with visible FAQ contains `"@type":"FAQPage"` and questions matching the page.

### 8. Title suffix and meta lengths
Fix: drop or shorten " | SupplementDecoded" in title template only, article titles unchanged. Trim meta descriptions to about 155 characters: homepage 177, /about 206, /contact 165, /ingredients 197, /medical-expert-review 178. Fix /ingredients double-pipe title. Homepage H1 "Dietary Supplements" is generic, replace with a descriptive H1 agreed with us, or flag for copy approval.
Verify: sampled title tags carry no suffix or fit about 60 characters, sampled meta descriptions at or under about 155.

### 9. Omega link and duplicate ingredients index
Evidence: "/ingredients/omega 3 fatty acids" href on homepage and /ingredients. Both /ingredients and /category/ingredients return 200, self-canonical, competing.
Fix: point omega link to /ingredients/omega-3. Keep /ingredients as the index, 301 /category/ingredients to /ingredients, update internal links, remove the duplicate from sitemap if present.
Verify: no href with a literal space on homepage or /ingredients; /category/ingredients returns 301 to /ingredients.

### 10. Privacy, terms, cookie consent
Fix: integrate Google Privacy and messaging once the AdSense account exists, or a Google-certified CMP: EEA, UK, Switzerland consent plus US state message, consent string before personalised ads. Privacy page: add EEA/UK/Switzerland consent wording, US state opt-out wording, name Kit as email provider, describe GA4, update last-updated date. Terms: copyright takedown contact and procedure, qualify intellectual property clause to exclude third-party product imagery used editorially.
Verify: first visit shows consent message and choice is stored; /privacy contains EEA, opt-out, and Kit; takedown contact findable from /terms or /contact.

---

## Priority B, by 2027-01-10 unless dated earlier

### 11. Kit DNS, by 2027-01-06
Public DNS 2026-12-27: SPF `v=spf1 include:_spf.mx.cloudflare.net ~all`, no Kit include, no DMARC. We supply exact Kit SPF include and DKIM records separately. Add them in Cloudflare, add DMARC if none exists, confirm who controls DNS. No broadcast until Kit shows domain verified.
Verify: public TXT lookup shows Kit include in SPF and DMARC record; Kit dashboard shows verified.

### 12. Pinterest claim tag
Add p:domain_verify meta tag or claim file for @supplementdecoded. Exact tag supplied separately.
Verify: tag in head source, Pinterest shows domain claimed.

### 13. AI summarize links pass full URL
Evidence: ChatGPT, Perplexity, Copilot links pass only the path, for example `q=Summarize...%3A%20%2Fsupplement-safety%2Fsculptique-review`, no domain, so the AI cannot fetch it.
Fix: pass the full canonical article URL, URL-encoded, in all three.
Verify: source hrefs contain `https%3A%2F%2Fwww.supplementdecoded.com%2F` followed by the article path.

### 14. 404 metadata
Evidence: /blog, /correction-policy, /ads.txt, /tag/undefined return correct 404 status but homepage title and homepage canonical.
Fix: 404 template gets its own title, no canonical to homepage, helpful links to homepage, recalls, categories.
Verify: curl -I shows 404, title is not the homepage title, no homepage canonical.

### 15. Small template fixes
- Homepage image alt says omega-3 while src is ashwagandha_bottle.jpg. Match alt to image or image to alt.
- /site.webmanifest name and short_name are empty. Set both to SupplementDecoded.
- Trust page dates stale: About, Contact, Editorial Independence, Editorial Policy, Fact-Checking show 2026-10-04; Privacy, Terms, Medical Disclaimer 2026-10-26. Update dates when copy changes, do not fake freshness without a change.
- Template images logo.png, supplement_podium.jpg, ashwagandha_bottle.jpg, og-default.jpg: serve WebP where practical, keep alt text.
- Hubs /recalls, /blood-thinners, /blood-sugar, /memory: add CollectionPage or ItemList schema.
- Confirm no template emits /tag/undefined for missing tags.
Verify: manifest names set, alt matches image, hub source contains ItemList or CollectionPage.

### 16. Topic hubs editing route
Make /recalls, /blood-thinners, /blood-sugar, /memory CMS-editable, or document the editing route and effort.
Verify: a hub edit can be made and seen live, or route documented.

### 17. ads.txt, only after publisher ID
Publish root ads.txt only when we supply the AdSense publisher ID, exact Google line. No placeholder.
Verify: /ads.txt 200 with correct ID, AdSense shows Authorized.

## Acceptance check we will run on 2026-12-29
Source HTML, not rendered DOM alone: /blog href absent, real social URLs present, related hrefs in source, sidebar TOC in source, claim strings absent, /correction-policy 200, FAQPage present, title suffix gone, no space hrefs, /category/ingredients 301, consent present, meta lengths trimmed. Anything JS-only will be reported as not done for crawler purposes.

Thank you. Please flag any item that cannot land by its date now, not on the deadline.

## Pinterest verification tag supplied 2026-12-27
Add in site head: <meta name="p:domain_verify" content="034c5da80bb214294aff2d129a90f982"/>
Rahul will click Claim your website only after tag is live in source.

# Verisource — Community Launch, Walkthrough Video & Benchmark Distribution Kit (`v1.0.0`)

All empirical URLs, free zero-signup protocol validators, and Streamable HTTP endpoints referenced below are live in production (`HTTP 200`):

- **2026 AI Search & Agent Readiness Study (`N = 40`):** `https://verisource.dev/benchmarks/ai-search-readiness-2026`
- **Free 60-Second Domain & 5-Page Link Scanner:** `https://verisource.dev/#scan`
- **11-Capability Platform & Agent CLI Walkthrough:** `https://verisource.dev/features`
- **Read-Only Crawler Transparency Spec (`VerisourceScan/1.0`):** `https://verisource.dev/scanner`
- **Zero-Dependency Local CLI (`@verisource/cli`):** `npx https://verisource.dev/downloads/verisource-cli.tgz --help`
- **Interactive 90-Second Product Tour:** `https://verisource.dev/tutorial`
- **Interactive White-Label Agency Sandbox:** `https://verisource.dev/agencies#sandbox`
- **7-CMS Starter Templates (`/agents.md` & `/llms.txt`):** `https://verisource.dev/templates`
- **WordPress Plugin & Shopify OS 2.0 Bridges:** `https://verisource.dev/connectors`
- **Free Zero-Signup Protocol Validators (`JSON-LD`, `/llms.txt`, `GPTBot` WAF, Shopify UCP):** `https://verisource.dev/tools`
- **25% Recurring Affiliate Partner Hub:** `https://verisource.dev/partners`
- **Streamable HTTP MCP Server (`dev.verisource/mcp@1.0.0`):** `https://mcp.verisource.dev/mcp`
- **1-Click Claude Web & ChatGPT OAuth 2.1 Connector:** `https://mcp.verisource.dev/oauth/mcp`
- **Hosted Customer Brand `/mcp` & W3C Chrome `WebMCP` Guide:** `https://verisource.dev/mcp-guide#hosted-brand-mcp`

---

## 1. Hacker News (`Show HN`) Technical Launch Post

### Title (<= 80 characters)
```text
Show HN: Verisource – Audit AI search citations, WAF blocks, and ship 7-CMS fixes
```

### Post Body (Copy-Paste)
```markdown
Hi HN — I built Verisource (https://verisource.dev), a read-write Generative Engine Optimization (GEO) scanner and stateless Streamable HTTP MCP server (`https://mcp.verisource.dev/mcp`).

Before launching, I ran a live HTTPS probe across 40 public domains spanning B2B SaaS, Shopify D2C, SEO agencies, and multi-location healthcare/home-service brands to measure real machine-readability rather than survey guesses (full domain-level dataset at https://verisource.dev/benchmarks/ai-search-readiness-2026):

1. **Open `/robots.txt` files mask silent CDN `HTTP 403` blocks:** 0 of 40 domains disallowed `GPTBot` or `PerplexityBot` at root in `/robots.txt`, yet 5.0% (`ridge.com` and `westerndental.com`) returned `HTTP 403 Forbidden` at the edge WAF when probed with real `GPTBot/1.2` or `PerplexityBot/1.0` `User-Agent` headers.
2. **One-third of `HTTP 200` `/llms.txt` responses are boilerplate or SPA soft-404s:** 30 of 40 domains returned status `200` on `GET /llms.txt`, but inspecting `Content-Type` and payloads exposed 3 Next.js/SPA `text/html` soft-404 shells (7.5%) and 7 auto-generated Shopify or Rank Math dumps (17.5%). Only 50.0% (20/40) serve curated brand specifications.
3. **The 80-point Shopify agent truth gap:** 8 of 10 D2C stores (80.0%) already respond on Shopify's `/api/ucp/mcp` Universal Commerce Protocol endpoint, yet 0 of 10 (0.0%) have customized `/agents.md`. Across all 40 domains, only `vercel.com` and `linear.app` (5.0%) serve a custom `/agents.md`.
4. **Base `JSON-LD` is common; `FAQPage` is scarce:** 82.5% (33/40) render homepage `application/ld+json`, while only 7.5% (3/40) include `FAQPage` Q&A nodes.

### Why I built a read-write engine instead of another passive chart tracker
Existing visibility trackers charge $245–$579/mo to plot mention percentages without fixing the underlying HTML, edge WAF rules, or hallucinated pricing claims. Verisource closes the loop:

- **Brand Truth & Hallucination Watchdog:** Extracts live storefront pricing and shipping banners into an editable Brand Truth Sheet, then diffs ChatGPT, Google Gemini, and Perplexity answers per bullet so competitor prices never cross-contaminate your alerts.
- **7-CMS Auto-Detection & `/ai-facts` Routing:** Fingerprints `Shopify`, `WordPress`, `Webflow`, `Wix`, `Squarespace`, `Framer`, and `Next.js`, generating syntax-validated `schema.org` `JSON-LD`, `/llms.txt`, `/agents.md`, Shopify `templates/agents.md.liquid`, and `<article class="verisource-ai-facts">` feeds for hosted site builders that forbid root static file uploads.
- **Stateless Streamable HTTP MCP v2 (`dev.verisource/mcp@1.0.0`) & Local `@verisource/cli`:** Built on `@modelcontextprotocol/server` v2 on Cloudflare Workers (zero deprecated `/sse` endpoints) plus a standalone Node 20+ CLI (`scan`, `verify`, `map`, `browse`, `record`, `run`, `log`, `agent --skill --install`) that emits compact `[h1]`/`[l1]`/`[n1]` handles instead of raw DOM dumps.

You can test any domain without creating an account via the homepage scanner (https://verisource.dev/#scan), explore the interactive split-screen playgrounds (https://verisource.dev/features), or run our free protocol validators (https://verisource.dev/tools). Happy to answer questions on the HTTP study, `VerisourceScan/1.0` crawler rules, Cloudflare Worker MCP metering, or Shopify `/api/ucp/mcp` behavior.
```

---

## 2. 1080p Walkthrough Video Script (4 Minutes 45 Seconds · 6 Scenes)

Record at `1920x1080` (`60fps`, clean browser chrome, zoom `110%` on desktop). Upload natively to LinkedIn, X, YouTube, and Product Hunt gallery slot #1.

- **Scene 01 (`0:00–0:40`) — Live 60-Second Grader & Silent WAF / Pricing Diff (`https://verisource.dev`):**
  - Paste a live domain into `#grader`. Highlight the auto-detected CMS badge (`AUTO-DETECTED: SHOPIFY` or `WEBFLOW`), `GPTBot` / `PerplexityBot` `HTTP 200` vs. `HTTP 403` WAF status, and the **Site Diagnosis & Action Plan** (`What's Wrong`, `Why It Costs You Customers`, `How You Fix It Without Coding`).
- **Scene 02 (`0:40–1:35`) — Step 01 Brand Truth Watchdog & Rival Share-of-Voice (`/dashboard` Step 01):**
  - Open Step 01 in **Guided Mode**. Show Mention Rate % vs. Citation Rate % across ChatGPT, Google Gemini, and Perplexity, a flagged shipping or pricing claim diffed against the verified **Brand Truth Sheet**, and 1-click **`✓ Verify Tracker Live`** confirming attribution telemetry.
- **Scene 03 (`1:35–2:30`) — Step 02 Tailored 1-Click AI Fix Prompt & Closed-Loop Verification (`/dashboard` Step 02):**
  - Click tactile `.vs-pill-btn` platform pills (`Shopify Theme (Liquid)`, `Webflow`, `WordPress`, `Coding Agent`). Click **`Copy Prompt for My AI`**, then click **`✓ Verify Live Fixes`** to show the `4/4 VERIFIED LIVE` (`JSON-LD`, `/llms.txt`, `/agents.md`, `AI Bot WAF`) scorecard.
- **Scene 04 (`2:30–3:20`) — Rival Comparison Page Studio & Live Page Verifier (`/dashboard` Step 02):**
  - Scroll to `#vs-citation-page-studio`, select a rival pill, generate a truth-locked `[Brand] vs. [Rival]` HTML/Markdown table + `FAQPage` `JSON-LD`, and click **`✓ Verify Page Live`** (`GPTBot` `HTTP 200` + SSR `<table>` check).
- **Scene 05 (`3:20–4:05`) — 60-Second Agency White-Label `/audit/[slug]` & `CTA CLICKED` / `PDF SAVED` Deal Alerts (`/dashboard` Step 03):**
  - Mint a branded `/audit/[slug]` link with custom agency hex color and booking calendar URL. Open `/audit/[slug]` in an incognito tab—showing zero Verisource branding, `↓ Brief (.md)`, and `Print / Save PDF`—click the booking CTA, and show the **`CTA CLICKED · 1x`** and **`PDF SAVED · 1x`** badges in Step 03.
- **Scene 06 (`4:05–4:45`) — Stateless Streamable HTTP `/mcp` in Cursor & Claude Desktop (`/dashboard` Step 03):**
  - Open the Step 03 `/mcp` Connection Hub, click **`⚡ Test Live /mcp Connection`** (`HTTP 200` handshake at `0` credit cost), and copy the `https://mcp.verisource.dev/mcp` JSON config into Cursor or Antigravity.

---

## 3. Founder Personal LinkedIn & X Launch Posts

### A. LinkedIn Benchmark + "Drop Your Domain" Live Audit Post
```text
We ran direct HTTPS readiness probes across 40 B2B SaaS, Shopify D2C, SEO agency, and multi-location service websites this week.

Four numbers stood out:

1. 0 of 40 blocked GPTBot in /robots.txt — yet 5.0% silently blocked GPTBot with HTTP 403 WAF rules at the CDN edge. Marketing teams think AI search crawlers can read their site while Cloudflare or Akamai drops the request.
2. 30 domains returned HTTP 200 on /llms.txt, but 10 of those 30 were either Next.js HTML soft-404 pages or unedited Shopify/plugin boilerplate. Only 50.0% ship a curated /llms.txt.
3. 80.0% of probed Shopify D2C brands already expose /api/ucp/mcp, yet 0.0% customized /agents.md with their real free-shipping threshold or return window. Across all 40 companies, only vercel.com and linear.app serve a custom /agents.md.
4. 82.5% have base homepage JSON-LD, but only 7.5% include Answer-First FAQPage schema.

That gap is why we launched Verisource v1.0 (https://verisource.dev) — an action engine that audits ChatGPT, Gemini, and Perplexity citations, catches hallucinated pricing claims, and generates ready-to-publish JSON-LD, /llms.txt, /agents.md, and /ai-facts fixes across all 7 CMS stacks ($49 / $99 / $249/mo vs. $245–$579/mo read-only trackers).

Full 40-domain dataset: https://verisource.dev/benchmarks/ai-search-readiness-2026

Drop your domain in the comments (or DM if client-confidential) and I will reply with your live GPTBot/PerplexityBot WAF status, CMS readiness check, and top citation gap.
```

### B. X (Twitter) Launch Thread (4 Posts)
```text
1/ We probed 40 live B2B SaaS, Shopify D2C, agency & multi-location domains over HTTPS to see how ready commercial sites actually are for ChatGPT Search, Perplexity & AI shopping agents:

- 50.0% custom /llms.txt (17.5% auto-boilerplate, 7.5% HTML soft-404s)
- 5.0% custom /agents.md (only vercel.com & linear.app)
- 7.5% homepage FAQPage JSON-LD
- 5.0% silent CDN HTTP 403 blocks on GPTBot despite open /robots.txt

Dataset: https://verisource.dev/benchmarks/ai-search-readiness-2026

2/ Wildest finding: 8 of 10 Shopify D2C stores (80%) already respond on /api/ucp/mcp, yet 0 of 10 customized /agents.md.

Stock Shopify /agents.md files point to generic Shop-skill boilerplate without your free-shipping threshold, return window, or SKU exclusions—so AI engines guess from old coupon blogs.

3/ Today we're shipping Verisource v1.0 (https://verisource.dev) + our Streamable HTTP MCP server (`https://mcp.verisource.dev/mcp`).

Scan any site -> catch pricing/shipping hallucinations -> copy 1 platform-tailored AI Fix Prompt (Shopify, WordPress, Webflow, Wix, Squarespace, Framer, Next.js) -> verify 4/4 live over HTTP.

4/ Reply with your domain below and I'll run a live GPTBot/PerplexityBot WAF + /agents.md + citation check on it right now.

Or test unauthenticated for $0 at https://verisource.dev/tools
```

---

## 4. Disclosed Practitioner Reddit Replies (`r/TechSEO`, `r/shopify`, `r/Cursor`)

### A. `r/TechSEO` — Diagnosing Silent `GPTBot` / `PerplexityBot` Drops & Soft-404 `/llms.txt`
```markdown
Check two failure modes we just measured across a 40-domain HTTP benchmark:

1. **Edge WAF `HTTP 403` vs. `/robots.txt`:** Checking `/robots.txt` alone misses CDN bot rules. Test your origin directly with `curl -I -A "Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.2; +https://openai.com/gptbot)" https://yourdomain.com` and verify it returns `HTTP 200` rather than `403` or a managed challenge.
2. **SPA `text/html` soft-404s on `/llms.txt`:** Several Next.js and React sites return `HTTP 200` with `Content-Type: text/html` on `/llms.txt`, serving an empty client bundle instead of `text/plain` or `text/markdown`.

Disclosure: I built Verisource — we published the full 40-domain HTTP table at https://verisource.dev/benchmarks/ai-search-readiness-2026 and put up a free zero-signup WAF + `/llms.txt` validator at https://verisource.dev/tools/ai-crawler-waf-checker if you want to test client domains quickly.
```

### B. `r/shopify` — Overriding Stock `/agents.md` Boilerplate Alongside `/api/ucp/mcp`
```markdown
Modern Shopify storefronts already expose `/api/ucp/mcp` and a default `/agents.md`, which is great for catalog discovery—but in our 10-store D2C HTTP check, 0 of 10 merchants had customized `/agents.md` beyond Shopify's generic `shop.app/SKILL.md` boilerplate.

Because that stock file omits your exact free-shipping minimum, local delivery radius, return window, and bundle exclusions, ChatGPT and Perplexity often pull outdated thresholds from third-party coupon sites. You can fix this in Online Store 2.0 by adding a `templates/agents.md.liquid` override (or publishing `/pages/ai-facts` with `FAQPage` + `Product` `schema.org` `JSON-LD`).

Disclosure: I built Verisource — you can grab the free copy-paste Shopify Liquid starter template at https://verisource.dev/templates or check your store's `/api/ucp/mcp` and `/agents.md` status free at https://verisource.dev/tools/shopify-ai-readiness-checker.
```

### C. `r/Cursor` & `r/ClaudeAI` — Auditing `JSON-LD` & `/agents.md` via Streamable HTTP MCP
````markdown
If you want Cursor or Claude Desktop to inspect live `GPTBot` WAF status, `JSON-LD` entity schemas, and `/llms.txt` / `/agents.md` coverage directly inside your repo workflow, add a stateless Streamable HTTP MCP entry to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "verisource": {
      "url": "https://mcp.verisource.dev/mcp"
    }
  }
}
```

Disclosure: I'm the engineer behind Verisource (`dev.verisource/mcp@1.0.0` in the Official MCP Registry). The `scan_domain_ai_readiness` tool runs with zero API key and `0` credits (3 custom domains/IP/day, 24h KV cache), and open starter templates for Next.js, Shopify, and Webflow are at https://verisource.dev/templates.
````

---

## 5. Product Hunt, DevHunt & Indie Hackers Launch Pack

- **Product Name:** `Verisource`
- **Tagline (<= 60 chars):** `Audit AI search citations & ship 1-click fixes across 7 CMSs`
- **Launch Status Framing:** `v1.0 Production Live` — **Founding Partner Rate Lock** (first 30 Pro `$99/mo` and Agency White-Label `$249/mo` workspaces lock current pricing for life; Starter `$49/mo` and Pro `$99/mo` include a 7-day `$0.00` card-upfront trial, plus a `$19` One-Time Audit Pass with zero recurring billing).
- **5-Slide Gallery Sequence:**
  1. `1080p` 4m45s end-to-end remediation & `/mcp` walkthrough video.
  2. Homepage 4-vertical **Before -> After Motion SVG Storyboard** (`/#sample-workflow`) + auto-detected CMS badge.
  3. Step 02 **1-Click AI Fix Prompt** + `4/4 VERIFIED LIVE` HTTP verification banner.
  4. White-label `/audit/[slug]` agency client brief + **`OPENED` / `PDF SAVED` / `CTA CLICKED`** deal alert badges (`/agencies#sandbox`).
  5. 2026 40-Domain AI Search Readiness Matrix (`50.0%` custom `/llms.txt`, `5.0%` custom `/agents.md`, `5.0%` silent `GPTBot` `HTTP 403`) + `/pricing#vs-pricing-roi-calculator`.

### Maker First Comment (Copy-Paste)
```text
Hey everyone — I built Verisource (https://verisource.dev) after watching B2B companies, Shopify brands, and agencies pay $250–$579/mo for passive AI visibility charts that never actually fix a single schema tag, WAF rule, or hallucinated price.

Verisource is a read-write GEO & Paid MCP action engine:
1. Scans ChatGPT, Google Gemini, and Perplexity to separate Mention Rate % vs. Citation Rate % and catch wrong pricing or shipping claims against your Brand Truth Sheet.
2. Auto-detects 7 CMS platforms (Shopify, WordPress, Webflow, Wix, Squarespace, Framer, Next.js) and generates syntax-validated JSON-LD, /llms.txt, /agents.md, /ai-facts, and Rival Comparison Pages with closed-loop HTTP verification.
3. Ships a 60-second white-label /audit/[slug] agency pitch generator ($249/mo for 15 client sites) with instant prospect open and booking CTA click alerts, plus a stateless Streamable HTTP MCP server at https://mcp.verisource.dev/mcp.

Try the free domain scanner at https://verisource.dev/#scan, explore the interactive split-screen playgrounds at https://verisource.dev/features, or read our 40-domain 2026 HTTP Readiness Study at https://verisource.dev/benchmarks/ai-search-readiness-2026. The first 30 Pro and Agency workspaces lock our Founding Partner Rate for life.
```

---

## 6. DevTools `/llms.txt` vs. `/agents.md` Adoption Gap — Hacker News & X Research Post

### A. X / LinkedIn Empirical Addendum Post
```text
We just audited 10 fast-growing DevTools & B2B SaaS sites (trigger.dev, inngest.com, turso.tech, tinybird.co, knock.app, workos.com, stytch.com, upstash.com, highlight.io, infisical.com) over live HTTP:

- 90% (9 of 10) ship a valid /llms.txt docs index.
- Only 20% (2 of 10 — tinybird.co & infisical.com) ship a custom /agents.md pricing & limits guardrail file.
- Only 10% (1 of 10 — upstash.com) ship all 3 JSON-LD pillars (Entity + Offer + FAQPage).

Developers are indexing their docs for LLMs, yet leaving pricing tiers, rate limits, and FAQ answers unguarded when Claude, Cursor, and Perplexity compare vendors.

Full addendum & 40-domain benchmark: https://verisource.dev/benchmarks/ai-search-readiness-2026
Or test your own repo/domain via our free MCP tool: https://mcp.verisource.dev/mcp
```

---

## 7. Expanded 90-Domain HTTP Study — The 35.3-Point Headless Commerce AI Penalty

### A. Hacker News / LinkedIn Data Post
```text
We expanded our live HTTP AI-readiness crawl to 90 commercial domains (45 consumer commerce storefronts and 45 B2B SaaS / AI infrastructure platforms — full searchable index at https://verisource.dev/reports).

The sharpest architectural split in the dataset was Headless Next.js Commerce vs. Native Shopify OS 2.0:

- 34 native Shopify OS 2.0 brands (Brooklinen, Away, Cuyana, Rothy's, Ritual, Monos) averaged 77.2 out of 100 on technical AI search readiness because Shopify exposes /api/ucp/mcp and server-rendered Product schema out of the box (though 31 of 34 still serve unedited stock /agents.md boilerplate).
- 10 custom headless Next.js consumer storefronts (WHOOP 34, AG1 34, Huckberry 34, Seed 34, Solo Stove 34, Bombas 39, Eight Sleep 52) averaged 41.9 out of 100 — a 35.3-point drop caused by stripped /api/ucp/mcp feeds, missing Offer/FAQPage JSON-LD, and edge WAF 403 blocks on GPTBot and PerplexityBot.
- Across all 45 B2B SaaS & AI infrastructure sites, 97.8% (44 of 45) now serve /llms.txt, while only 31.1% (14 of 45) publish a custom /agents.md pricing and rate-limit specification.

Live side-by-side protocol diff (Huckberry 34 vs. Rothy's 81): https://verisource.dev/vs?a=huckberry.com&b=rothys.com
Full 2026 methodology & cohort breakdown: https://verisource.dev/benchmarks/ai-search-readiness-2026
```

### B. X (Twitter) Rivalry Card Post
```text
Brands spend $200k+ going headless on Next.js, then lose half their AI search readiness overnight.

Across 90 live HTTP audits:
• Native Shopify OS 2.0 (34 stores): 77.2 out of 100 avg
• Custom Headless Next.js DTC (10 stores): 41.9 out of 100 avg (-35.3 pts)

Compare any 2 domains live: https://verisource.dev/vs?a=huckberry.com&b=rothys.com
```

---

## 8. 160-Domain AI Infrastructure & SaaS Protocol Paradox (Show HN & LinkedIn Update)

### A. Show HN / Reddit (`r/LocalLLaMA` & `r/SaaS`) Empirical Thread
```text
Title: We audited 160 SaaS, commerce, and AI agent domains over HTTPS — 74.4% ship /llms.txt, yet 97.5% fail 3-pillar JSON-LD (and Perplexity scores 39/100)

Over the past week we expanded our open HTTP protocol index (VerisourceScan/1.0) to 160 recognizable domains across B2B SaaS (83), Native Shopify OS 2.0 (56), and Custom Headless Next.js storefronts (21).

Every domain was tested live for GPTBot/OAI-SearchBot/PerplexityBot/ClaudeBot WAF access, non-JS HTML word count, /llms.txt, /agents.md, and 3-pillar schema.org JSON-LD (Organization + Offer pricing + FAQPage).

Four findings stood out across the 160-domain dataset (mean score: 68.4 out of 100):
1. /llms.txt went mainstream, /agents.md did not: 74.4% (119 of 160) now return HTTP 200 on /llms.txt, yet 83.8% (134 of 160) still lack a verified /agents.md pricing and exclusion spec.
2. 97.5% fail 3-pillar JSON-LD: Only 4 of 160 domains (2.5%) expose Organization identity, Offer pricing, and FAQPage schema together on the root page.
3. Even AI companies block or starve AI crawlers: Across 18 AI search, agent, and inference domains, mean readiness is 65.5 out of 100 — e2b.dev and warp.dev hit 84 out of 100, while perplexity.ai scores 39 out of 100 under edge WAF restrictions and langchain.com / groq.com sit at 52 out of 100.
4. The Headless Commerce gap held at -33.4 points: 56 native Shopify OS 2.0 stores average 76.9 out of 100, while 21 custom headless Next.js consumer stores average 43.5 out of 100.

Full searchable 160-domain leaderboard: https://verisource.dev/reports
Methodology & charts (FIG 13 & FIG 14): https://verisource.dev/benchmarks/ai-search-readiness-2026
```

### B. LinkedIn Founder Data Post (AI Company Paradox)
```text
We just crossed 160 live HTTPS domain audits in our 2026 AI Search Readiness Index — including 18 leading AI search, agent, and inference companies.

The biggest surprise in the data:

77.8% of AI infrastructure companies now publish /llms.txt.
Yet 88.9% still omit /agents.md pricing guardrails, and 97.5% of all 160 audited sites fail 3-pillar JSON-LD (Entity + Offer + FAQPage).

Even wilder:
• e2b.dev & warp.dev: 84 out of 100
• cursor.com & llamaindex.ai: 72 out of 100
• langchain.com & groq.com: 52 out of 100
• perplexity.ai: 39 out of 100 (strict edge WAF restrictions on external crawlers)
• figma.com: 38 out of 100 vs. webflow.com: 72 out of 100

Inspect all 160 scorecards or benchmark any 2 domains head-to-head for free:
https://verisource.dev/benchmarks/ai-search-readiness-2026
```

---

## 9. B2B Fintech & HRIS Edge WAF Study (N = 7 Enterprise Platforms)

### A. LinkedIn / Hacker News Data Post
```text
We audited 7 enterprise fintech, corporate spend, and HRIS platforms over live HTTPS (Mercury, Deel, Brex, Ramp, Rippling, Gusto, and Carta) as our open AI Search Readiness Index crossed 190 domains.

Enterprise security teams are unintentionally handing AI search citations to rivals:

• Cohort Mean: 51.7 out of 100 (-16.7 points below our 68.4 SaaS & Commerce index mean).
• 42.9% (3 of 7 — Rippling, Gusto, Carta) block GPTBot and PerplexityBot at the edge firewall or robots.txt layer. On Gusto (34 out of 100) and Carta (34 out of 100), non-JS HTML collapses to 3 visible words.
• Rippling (54 out of 100) invested in publishing /llms.txt and 2 of 3 JSON-LD schema pillars (1,506 SSR words), yet edge bot blocks still hand an +8-point retrieval lead to Deel (62 out of 100, HTTP 200).
• 0 of 7 (0.0%) publish a verified /agents.md fee and plan guardrail file (Brex 58 vs. Ramp 58 — tied at 1 of 3 JSON-LD pillars), forcing ChatGPT Search and Perplexity to pull pricing comparisons from outdated Reddit threads and affiliate tables.

Side-by-side protocol diffs:
• Deel (62) vs. Rippling (54): https://verisource.dev/vs/deel-com-vs-rippling-com
• Brex (58) vs. Ramp (58): https://verisource.dev/vs/brex-com-vs-ramp-com
• Full 2026 study & FIG 15 chart: https://verisource.dev/benchmarks/ai-search-readiness-2026#fintech-hris-waf-penalty
```

---

## 10. 200-Domain Q4 2026 Landmark Release (Show HN, LinkedIn & Press Summary)

### A. Show HN / LinkedIn Landmark Post (`N = 200` Live HTTPS Audits)
```text
Title: We audited 200 SaaS and commerce domains over live HTTPS — here is the Q4 2026 AI Search Protocol Ledger

Our open HTTP readiness index (VerisourceScan/1.0) just crossed 200 live-audited commercial domains across B2B SaaS & AI infrastructure (113), Native Shopify OS 2.0 (65), and Custom Headless Next.js storefronts (23).

Every scorecard and 6-dimension head-to-head diff is public in both HTML and raw Markdown (?format=md):

• Overall Index Mean (N = 200): 67.4 out of 100
• /llms.txt Published (HTTP 200): 72.0% (144 of 200)
• Verified Custom /agents.md Rulebook: 15.0% (30 of 200) — 85.0% still lack machine-readable pricing and policy guardrails
• Full 3-Pillar Schema.org JSON-LD (Entity + Offer + FAQPage): 2.5% (5 of 200) — 97.5% fail full homepage schema coverage
• Edge WAF / Bot Restrictions (GPTBot or PerplexityBot blocked): 11.5% (23 of 200), jumping to 42.9% inside enterprise fintech & HRIS
• Architecture Split: 65 Native Shopify OS 2.0 stores average 76.5 out of 100 vs. 23 Custom Headless Next.js DTC stores at 42.8 out of 100 (-33.7 pts)

Search all 200 scorecards: https://verisource.dev/reports
38 Head-to-Head Matchup Benchmarks: https://verisource.dev/vs#all-published-matchups
Full 2026 Benchmark & Charts: https://verisource.dev/benchmarks/ai-search-readiness-2026#q4-200-domain-landmark
```

---

## 11. Hosted Brand Truth `/mcp`, W3C Chrome `WebMCP` & 1-Click OAuth 2.1 Launch Update (`N = 360` Scorecards · `102` Matchups)

### A. LinkedIn / X Founder Product Announcement
```text
Everyone on LinkedIn is warning that SaaS tools without MCP connectors will go obsolete.

We shipped two layers instead of one—both live today on https://verisource.dev:

1. 1-Click OAuth 2.1 Connector for Claude Web (claude.ai) & ChatGPT (chatgpt.com):
Paste https://mcp.verisource.dev/oauth/mcp into Custom Connectors. RFC 7591 Dynamic Client Registration + PKCE S256 connects your Verisource workspace in one click—zero JSON editing, zero manual API key pasting.

2. Hosted Customer Brand /mcp + W3C Chrome WebMCP (navigator.modelContext):
Every Starter ($49/mo), Pro ($99/mo), and Agency ($249/mo) domain now gets its own hosted, read-only Brand Truth MCP server (/b/{domain}/mcp) plus an edge-cached Chrome WebMCP script (/webmcp.js). Paste 2 lines into <head> and AI shopping assistants or Chrome browser agents can directly call get_verified_pricing_and_offers, verify_brand_claim, compare_with_competitor, and get_official_faqs. Zero backend engineering required.

Agencies on our $249/mo White-Label plan can now deliver up to 15 hosted client /mcp + Chrome WebMCP servers alongside branded /audit/[slug] scorecards.

We also just crossed 360 live audited domain scorecards (/reports) and 102 head-to-head domain protocol benchmarks (/vs).

Live spec & 2-line embed guide: https://verisource.dev/mcp-guide#hosted-brand-mcp
```

---

## 12. 500-Domain Empirical AI Search & Agent Readiness Launch Pack (`N = 500` Scorecards · `150` Matchups)

### A. Show HN / Reddit (`r/TechSEO` & `r/SaaS`) Flagship Data Post
```text
Title: We audited 500 SaaS and commerce domains over live HTTPS — 90% omit custom /agents.md, 96.6% fail 3-pillar JSON-LD

Over the past month we scaled our read-only HTTP readiness index (VerisourceScan/1.0) to 500 recognizable websites — 374 B2B SaaS platforms and 126 consumer commerce storefronts — plus 150 static head-to-head protocol comparisons.

Every domain was tested live for GPTBot/OAI-SearchBot/PerplexityBot/ClaudeBot WAF access, server-rendered HTML word extraction, /llms.txt, /agents.md, and 3-pillar schema.org JSON-LD (Entity Identity + Offer Pricing + FAQPage).

Five empirical numbers stood out across N = 500 (overall mean: 65.4 out of 100):
1. 65.6% (328 of 500) now publish /llms.txt, but only 10.0% (50 of 500) maintain a custom /agents.md pricing and policy rulebook (390 missing, 60 serving unedited boilerplate).
2. 96.6% fail 3-pillar JSON-LD: 65.0% publish Entity schema and 17.4% publish Offer pricing, yet only 7.0% (35 of 500) include FAQPage Q&A schema and just 3.4% (17 of 500) pass all three pillars together.
3. 10.6% (53 of 500) block GPTBot or PerplexityBot via /robots.txt or edge WAF HTTP 403 rules — including major SaaS and analytics brands like snowflake.com (34), tableau.com (34), 6sense.com (34), and canva.com (29).
4. The -28.7-point Headless Commerce penalty held at scale: 83 native Shopify OS 2.0 stores average 76.5 out of 100 vs. 45 custom headless Next.js DTC storefronts at 47.8 out of 100.
5. Modern CMS builders outperformed raw Next.js marketing shells on average: WordPress (66.9), Framer (66.7), and Webflow (65.3) beat Custom Code / Next.js overall (62.5 across 333 sites).

Every scorecard and comparison is open in HTML and raw Markdown (?format=md):
• Search all 500 scorecards: https://verisource.dev/reports
• Browse 150 head-to-head matchups: https://verisource.dev/vs
• Full N = 500 study & FIG 16 chart: https://verisource.dev/benchmarks/ai-search-readiness-2026#q4-500-domain-landmark
• Turn your site into a Hosted Brand /mcp + W3C Chrome WebMCP server (2-line embed): https://verisource.dev/mcp-guide#hosted-brand-mcp
```

### B. LinkedIn Founder Data Post (`N = 500` Landmark)
```text
We just crossed 500 live HTTPS website audits in our 2026 AI Search & Agent Readiness Index (374 B2B SaaS + 126 commerce brands).

The numbers explain why ChatGPT Search, Gemini, and Perplexity keep hallucinating pricing and citing smaller rivals:

• 65.6% (328 of 500) ship /llms.txt
• Only 10.0% (50 of 500) ship a custom /agents.md pricing & exclusion spec
• Only 3.4% (17 of 500) pass all 3 JSON-LD pillars (Entity + Offer + FAQPage)
• 10.6% (53 of 500) silently restrict GPTBot or PerplexityBot at the firewall
• Native Shopify OS 2.0 (76.5 avg) beats Custom Headless Next.js DTC (47.8 avg) by +28.7 points

Some of the sharpest head-to-head gaps in the live dataset:
• Postman (84) vs. Insomnia (52)
• Bitwarden (74) vs. 1Password (52)
• Vessi (84) vs. Cariuma (52)
• Fireworks AI (84), GitBook (84), Supabase (84) vs. Snowflake (34), Tableau (34), Canva (29)

Static files alone are only step one — every Verisource plan now also gives your site a Hosted Brand /mcp server + W3C Chrome WebMCP script via a 2-line <head> embed, plus 1-click OAuth 2.1 for Claude Web and ChatGPT Connectors.

Check if your brand is already in the 500-domain index (or scan free in 60 seconds):
https://verisource.dev/benchmarks/ai-search-readiness-2026#q4-500-domain-landmark
```

### C. X (Twitter) 4-Post Thread (`N = 500`)
```text
1/ We probed 500 live B2B SaaS & commerce websites over HTTPS to measure real AI search & agent readiness.

The headline numbers (N = 500, mean 65.4 out of 100):
• 65.6% publish /llms.txt
• 10.0% publish a custom /agents.md rulebook
• 3.4% pass 3-pillar JSON-LD (only 7.0% have FAQPage)
• 10.6% block GPTBot or PerplexityBot

2/ CMS & architecture breakdown across 500 live sites:
• Native Shopify OS 2.0 (83): 76.5 avg
• WordPress (29): 66.9 avg
• Framer (12): 66.7 avg
• Webflow (43): 65.3 avg
• Custom Next.js (333): 62.5 avg
• Headless Next.js DTC (45): 47.8 avg (-28.7 pts vs. Native Shopify)

3/ Sharpest brand matchups live right now:
• Bitwarden (74) vs. 1Password (52): verisource.dev/vs/1password-com-vs-bitwarden-com
• Postman (84) vs. Insomnia (52): verisource.dev/vs/postman-com-vs-insomnia-rest
• Close (84) vs. Copper (68): verisource.dev/vs/close-com-vs-copper-com

4/ Search all 500 live scorecards + 150 matchups free — or deploy a Hosted Brand /mcp + Chrome WebMCP endpoint on your site in 2 lines of HTML:

https://verisource.dev/benchmarks/ai-search-readiness-2026#q4-500-domain-landmark
```

---

## 13. Jan 6–8, 2027 Post-Holiday Coordinated Launch Pack (`N = 550` Scorecards · `175` Matchups · `npx @verisource/cli`)

> **Execution Calendar (Locked):**
> - **Mon Jan 5 (`8:30 AM` recipient time):** Send the `3` staged `0-link` boutique agency drafts (`Marcel Digital`, `Go Up`, plus LinkedIn/X DM to `Mark Williams-Cook / Candour`) after discarding the `4` duplicate Dec-23 drafts (`WARM_OPENED_FOLLOWUPS.md`).
> - **Tue Jan 6 (`8:30 AM ET` sharp):** Submit **Show HN** below (`URL`: `https://verisource.dev`), post the Maker First Comment within `60` seconds, and reply to every domain comment with live CLI output for 3 hours.
> - **Wed Jan 7 (`9:00 AM CT`):** Publish the **Zero-Link LinkedIn Post** below (link ONLY in Comment #1 after 2 minutes!) + the `r/shopify` Shopify `/agents.md` teardown (`FOUNDER_PERSONAL_CLOSING_KIT.md` Pack 3B) + `r/TechSEO` crawler breakdown below.
> - **Thu Jan 8 (`9:00 AM CT`):** Send the `11` personalized newsletter/creator Data-PR DMs (`PARTNER_CREATOR_OUTREACH.md`), starting with the 3 live-audited low-score hooks (`detailed.com` `18/100`, `shopifreaks.com` `28/100`, `marketingsyrup.com` `38/100`).

### A. Tue Jan 6 (`8:30 AM ET`) — Show HN Submission (`Zero Sales Hype`)

- **Submission URL:** `https://verisource.dev`
- **Title (`77 chars`):**
```text
Show HN: Verisource – CLI & MCP server that probes AI search readiness (N=550)
```
- **Maker First Comment (Post within 60 seconds of submitting):**
```markdown
Hi HN — I built Verisource (https://verisource.dev) and a standalone CLI (`npx @verisource/cli scan <domain>`) after noticing ChatGPT Search and Perplexity were quoting wrong shipping minimums on two Shopify coffee stores I run.

Instead of guessing from surveys, we ran live read-only HTTPS probes across 550 SaaS and e-commerce domains (full dataset + raw Markdown API at https://verisource.dev/benchmarks/ai-search-readiness-2026):

- **64.5% (355/550) publish `/llms.txt`, yet only 3.8% (21/550) pass all 3 commercial JSON-LD pillars** (`Organization`/`LocalBusiness` + `FAQPage` + `Offer` pricing). Most teams dropped in an `/llms.txt` plugin and left structured pricing and Q&As empty.
- **10.9% (60/550) hit AI retrieval crawlers (`GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`) with edge WAF `HTTP 403` challenges** — often while `/robots.txt` explicitly says `Allow: /` because Cloudflare Bot Fight Mode drops unverified cloud IPs.
- **Native Shopify OS 2.0 beat headless Next.js DTC stores by +29 points (`76.5` vs `47.5/100`).** 74 of 83 Shopify stores expose `/api/ucp/mcp`, yet 60 still serve Shopify's blank default `/agents.md` boilerplate.

A few engineering choices under the hood:
1. **Stateless Streamable HTTP MCP v2 on Cloudflare Workers (`https://mcp.verisource.dev/mcp`):** Built on `@modelcontextprotocol/server` v2 with RFC 7591 Dynamic Client Registration + PKCE `S256` OAuth 2.1 at `/oauth/mcp` (no deprecated `/sse`). The `scan_domain_ai_readiness` tool runs unauthenticated with 24h KV caching.
2. **Strict SSRF & DNS-rebinding guards:** Blocks RFC1918, CGNAT, link-local metadata IPs, `.nip.io`/`.sslip.io` rebinding suffixes, and non-80/443 ports before any outbound fetch.
3. **Zero-signup web & CLI workflow:** You can test any domain directly via `npx @verisource/cli scan yourcompany.com`, our free web validators at `https://verisource.dev/tools`, or the homepage scanner with no login.

Happy to dig into the crawler dataset, Shopify's `/agents.md` and `/api/ucp/mcp` behavior, or Cloudflare Worker MCP architecture — and if you drop a domain in the comments, I will run a live HTTP + JSON-LD diff on it right here.
```

### B. Wed Jan 7 (`9:00 AM CT`) — Zero-Link LinkedIn Post (Fixes Dec 22 Algorithm Suppression)

> **CRITICAL LINKEDIN RULE:** Do **NOT** write `.txt`, `.md`, `.js`, or `https://` anywhere inside the post body—LinkedIn converts filenames into external links and throttles impressions. Use `llms-txt`, `robots-txt`, `agents-md`, and `NextJS` in the body, attach `verisource-n500-ai-readiness-infographic.png`, and put the link **ONLY in Comment #1** two minutes later.

```text
Everyone in SEO is debating llms-txt right now.

So we probed 550 live SaaS and Shopify websites over raw HTTPS to see what actually breaks when ChatGPT and Perplexity crawl a site.

Four numbers surprised us:

1. 64.5% published an llms-txt file — yet only 3.8% (21 of 550) passed all 3 commercial JSON-LD schema pillars (Organization, FAQPage, and Offer pricing).
2. 10.9% (60 sites) returned silent HTTP 403 edge firewall blocks to AI search crawlers — even when their robots-txt said Allow.
3. Native Shopify OS 2.0 storefronts beat custom headless NextJS DTC builds by 29 points (76.5 vs 47.5 out of 100).
4. 60 of 83 Shopify stores still serve Shopify's blank default agents-md boilerplate with zero free-shipping thresholds or return policies.

Most AI visibility dashboards charge $245 to $399 a month just to show a chart saying you are invisible.

I built Verisource so teams can run the live check, catch pricing hallucinations, and export the exact platform fix in under 10 minutes.

Drop your domain (or a client domain) in the comments and I will reply with your live crawler check, JSON-LD pillar score, and top AI search gap.
```

- **LinkedIn Comment #1 (Post 2 minutes after publishing):**
```text
Full 550-domain open dataset + free zero-signup scanner: https://verisource.dev/benchmarks/ai-search-readiness-2026
(Or run locally from your terminal: npx @verisource/cli scan yourdomain.com)
```

### C. Wed Jan 7 (`11:00 AM CT`) — `r/TechSEO` Technical Breakdown (`Zero Pitch in Body`)

- **Title:** `We probed 550 commercial domains over raw HTTPS: 64.5% ship /llms.txt, only 3.8% pass 3-pillar JSON-LD, and 10.9% silently 403 AI bots`
```markdown
There has been a lot of justified skepticism here about `/llms.txt` being placebo while core crawlability and structured data get ignored. We ran live read-only HTTPS checks across 550 SaaS and e-commerce domains to put real numbers on it:

- **`/llms.txt` adoption vs. actual structured data:** `64.5%` (`355/550`) returned `HTTP 200` on `/llms.txt` (including dozens of SPA HTML soft-404s), yet only **`3.8%` (`21/550`)** shipped all 3 commercial JSON-LD pillars (`Organization`/`LocalBusiness`, `FAQPage`, and `Offer` pricing) in initial non-JS HTML. `FAQPage` appeared on just `7.6%` of homepages.
- **Silent CDN `403` vs. `robots.txt`:** `10.9%` (`60/550`) restricted or challenged `GPTBot`, `OAI-SearchBot`, or `PerplexityBot` at the CDN edge (typically Cloudflare Bot Fight Mode challenging unverified cloud IPs) even when `/robots.txt` explicitly allowed them. Enterprise fintech/HRIS sites hit a `42.9%` block rate.
- **SSR vs. Headless Next.js penalty:** Across `83` native Shopify OS 2.0 stores vs. `45` custom headless Next.js DTC stores, native Shopify averaged `76.5/100` vs. headless at `47.8/100` — largely because headless setups stripped `Offer`/`FAQPage` JSON-LD and server-rendered text from initial HTML.
- **CMS averages:** WordPress (`66.9`), Framer (`66.7`), and Webflow (`65.3`) all edged out Custom Code / Next.js (`62.5` across `333` sites) on initial non-JS extractability.

If anyone wants to sanity-check a client domain without writing curl scripts, drop the URL below and I'll reply with the live crawler HTTP statuses, non-JS word count, and JSON-LD pillar breakdown. *(Disclosure: I built Verisource to automate these HTTP checks — the raw 550-domain study is public at https://verisource.dev/benchmarks/ai-search-readiness-2026 and the free checkers at `/tools` require zero login.)*
```






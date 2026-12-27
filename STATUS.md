# STATUS.md — VeriSource Build State & GTM Focus

> **Milestone History Archive:** Full `M0.1–M120+` chronological ledger moved to [docs/archive/STATUS_HISTORY_2026.md](docs/archive/STATUS_HISTORY_2026.md) to keep session context lean.

## Current Production State
- **Web App:** `https://verisource.dev` (Vercel Next.js + Supabase RLS + Stripe billing + 25% recurring Partner Engine; `115/115` E2E & `>= 9.5/10` Quality Gate green; all `178` `/audit/[slug]` briefs extended through `2027-06-30`)
- **Streamable HTTP MCP Server:** `https://mcp.verisource.dev/mcp` & OAuth 2.1 `https://mcp.verisource.dev/oauth/mcp` (Cloudflare Worker `@modelcontextprotocol/server` v2.4, allowlisted for Google Antigravity Local & Remote Agents + Claude + ChatGPT, Official MCP Registry `dev.verisource/mcp@1.0.0` + Glama)
- **Workspace Root:** `C:\Antigravity\VeriSource\verisource-monorepo` (`pnpm` `9.15.0` installed natively)
- **Official Antigravity Plugin Bundle:** `antigravity-plugin/` (`agy plugin validate --strict` `EXIT 0`, **SUBMITTED `2026-12-17`** to the Google Antigravity Partner Marketplace under `Anchor DataWorks LLC`)

## Locked Architectural & Distribution Invariants
1. **Product Surface Feature Freeze (`M120+`):** Core product, CLI, `/mcp` (5 tools), homepage, and 3-Tab Console are **100% feature-complete**. Focus `100%` on outbound GTM, warm deal closing (`9` non-internal signups / `8` B2B & active organic signups + `37` opened briefs + Watchdog human-open leads), programmatic `/reports` & `/vs/[matchup]` SEO rows, and Antigravity Marketplace distribution.
2. **Quality Gate (`>= 9.5/10`):** Zero banned AI lexicon (`delve`, `tapestry`, `elevate`, `seamless`, `comprehensive`, etc.) across all web, `/audit/[slug]`, `/agents.md`, and `/llms.txt` outputs.
3. **3-Tab UI Cap & Security:** `['sidePanel', 'activeTab']` least-privilege MV3 extension; Supabase `trg_protect_profile_billing`; SSRF guards; `1` cached / `10` live credit `/mcp` metering; rolling `+90d` fixture `expires_at`.
4. **Patient Zero Shipping Truth:** `aurearoasters.com` (`$22–$28`, `2+` bags free shipping) · `mosaicroasters.com` (`$50+` free US shipping, `$54.95` 3-Bag Flight, 25-mi Springfield delivery).

## Next 3 Immediate Priorities
1. **Upload WordPress.org `v1.0.2.zip` + Microsoft Edge Add-ons (`BUILT & VERIFIED 2026-12-26`):** Upload `build/verisource-ai-facts-geo-connector-wp-v1.0.2.zip` (`0` `phpcs:ignore`, late-escaped virtual `/llms.txt` & `/agents.md`, `76/76` unit tests green) at `https://wordpress.org/plugins/developers/add/` to complete Review `25Dec26/4.4`, and upload `build/verisource-chrome-mv3-v1.0.1.zip` to Edge Add-ons.
2. **Close First 3–5 Paid Customers via `$149` / `$49` (`FOUNDING49`) Done-For-You Wedge (`2026-12-27 -> 2027-01-05`):** Deploy `M165` (`public.grader_scans` + `public.affiliate_partners` + 1-domain free `/dashboard` persistence + 7-day ISR / 24h edge CDN CPU guard), send 15 personal founder `$49` case-study messages, and submit 5 daily proof-attached Upwork / Shopify forum proposals using `$149` Stripe Payment Link (`https://buy.stripe.com/14A14m80n6KB7N5dpq5sA02`).
3. **Post-Holiday Jan 5–8 Coordinated Wave:** Confirmed `Re:signal`, `eHouse Studio`, `Embryo`, and `Propellernet` already sent `2026-12-23` (4 duplicate Gmail drafts flagged to discard); staged `3` verified `0-link` boutique agency drafts (`Marcel Digital`, `Candour`, `Go Up` + 45s Loom reply script) for `Mon 2027-01-05 8:30 AM`; launch `Show HN` `Tue 2027-01-06 8:30 AM ET`, `r/shopify` + `r/TechSEO` `Wed Jan 7`, and `11` newsletter partner notes (`detailed.com` `18/100`, `shopifreaks.com` `28/100`, `marketingsyrup.com` `38/100`) `Thu Jan 8`.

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
1. **Cake Agency Hot-Lead Dispatched (`2026-12-30`) & 3 Quick Manual Items:** Sent plain-text `nick@verisource.dev` follow-up to **Cake Agency (`chris@cake.agency`)** (`01a2c8e3-fdcb-7162-93e4-5b54a199748e`, `10/10` quality) citing enriched [`bafflehaus-com-112f`](https://verisource.dev/audit/bafflehaus-com-112f); `COMMUNITY_LAUNCH_KIT.md` fixed (`76/76` `@verisource/core-geo` unit tests green). Manual items: paste `supabase/migrations/20261226_m165_grader_scans_and_partners.sql` in Supabase SQL Editor; upload `build/verisource-ai-facts-geo-connector-wp-v1.0.2.zip` to WordPress.org; connect GA4 + GSC in Adspirer.
2. **Close First 3–5 Paid Customers via `$149` / `$49` (`FOUNDING49`) Done-For-You Wedge (`2026-12-30 -> 2027-01-05`):** Live `$149`/`$49 FOUNDING49` Stripe Payment Link (`https://buy.stripe.com/14A14m80n6KB7N5dpq5sA02`) now surfaced on `/`, `/pricing`, and `/audit/[slug]` alongside cited-URL value framing + `/api/grader` crawler guard. Send 5 daily warm-network `$49` messages (real competitor/pricing proof, zero `/llms.txt` hype) and 5 daily proof-attached Upwork / `r/forhire` proposals.
3. **Post-Holiday Jan 5–8 Coordinated Wave:** Verified **`7` unsent boutique agency drafts** in `verisourcedev@gmail.com` (`Re:signal`, `eHouse Studio`, `Embryo`, `Propellernet` — previously mislogged as sent — plus `Marcel Digital`, `Candour`, `Go Up`; `medius-com-gupi`, `vetster-com-b1hx`, `lawhive-co-uk-1smq` now enriched with real rivals & sources). Hold for **`Mon 2027-01-05 8:30 AM`** (prefer `nick@verisource.dev` relay), launch `Show HN` `Tue Jan 6 8:30 AM ET`, `r/shopify` + `r/TechSEO` `Wed Jan 7`, and newsletter partner DMs `Thu Jan 8`.

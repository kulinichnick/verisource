import { resolveCoreGeoEnv, type RawEnvInput } from '../config/env.js';
import {
  enforceQualityGate95,
  type EnforcedQualityArtifact,
} from '../critic/quality-gate.js';
import type {
  AgencyPitchReportRow,
  AgentsMdStatus,
  AiEngine,
  BrandTruthSheet,
  CitationSnapshotRow,
  DomainRow,
  FanoutTelemetryType,
  FixType,
  GeneratedFixRow,
  HallucinationDetail,
  LlmsTxtStatus,
  PitchSummaryPayload,
  RobotsAiBotStatus,
  ShopifyMcpStatus,
} from '../db/types.js';
import { PATIENT_ZERO_DOMAINS } from '../fixtures/patient-zero.js';
import {
  classifyIndustryVertical,
  generateGeoFixBundle,
  type GeneratedFixDraft,
  type IndustryVerticalId,
} from '../generator/fix-generator.js';
import {
  analyzeCrawlerHtmlReadability,
  inspectJsonLdAiReadiness,
  matchesPublicHostname,
  normalizePublicDomain,
  probeDomainHttpReadiness,
  type CrawlerReadabilityReport,
  type DomainHttpProbeResult,
  type JsonLdAiReadinessSummary,
} from '../scanner/bot-waf-prober.js';
import {
  getWebsitePlatformMeta,
  type WebsitePlatformId,
} from '../scanner/cms-detector.js';
import {
  crawlDomainSiteHealth,
  type SiteHealthScanReport,
} from '../scanner/site-health-crawler.js';
import {
  generateDefaultPromptsForDomain,
  generateUnbrandedDiscoveryPrompt,
  runMultiEnginePromptScan,
  type EngineScanResult,
} from '../scanner/fanout-scanner.js';
import {
  generateSuggestedBuyerPrompts,
  type SuggestedBuyerPrompt,
} from '../scanner/prompt-discovery.js';
import {
  inspectShopifyStorefront,
  type ShopifyInspectionResult,
} from '../shopify/shopify-adapter.js';
import {
  autoDraftBrandTruthSheet,
  computeAccuracyScore,
} from '../watchdog/hallucination-watchdog.js';

export interface ReadinessScanSummary {
  domainUrl: string;
  hostname: string;
  brandName: string;
  industryVertical: IndustryVerticalId;
  visibilityScore: number;
  accuracyScore: number;
  isShopify: boolean;
  detectedPlatform?: WebsitePlatformId;
  detectedPlatformLabel?: string;
  shopifyMcpStatus: ShopifyMcpStatus;
  agentsMdStatus: AgentsMdStatus;
  llmsTxtStatus: LlmsTxtStatus;
  robotsAiBotStatus: RobotsAiBotStatus;
  jsonLdCount: number;
  jsonLdReadiness?: JsonLdAiReadinessSummary;
  crawlerReadability?: CrawlerReadabilityReport;
  siteHealth?: SiteHealthScanReport;
  samplePromptResult: {
    promptText: string;
    aiEngine: string;
    brandMentioned: boolean;
    competitorsMentioned: string[];
    citedSourceUrlsBlurred: string[];
    hallucinationDetected: boolean;
    fanoutTelemetryType?: FanoutTelemetryType;
    decompiledFanoutQueries?: string[];
  };
  upgradeUrl: string;
}

export interface FullGeoAuditResult {
  domainUrl: string;
  hostname: string;
  brandName: string;
  industryVertical: IndustryVerticalId;
  visibilityScore: number;
  accuracyScore: number;
  probe: DomainHttpProbeResult;
  shopify: ShopifyInspectionResult;
  brandTruthSheet: BrandTruthSheet;
  trackedPrompts: string[];
  scanResults: EngineScanResult[];
  allHallucinations: HallucinationDetail[];
  fixes: GeneratedFixDraft[];
  pitchSummaryPayload: PitchSummaryPayload;
}

export interface LiveFixCheckItem {
  id: 'json_ld' | 'llms_txt' | 'agents_md' | 'crawler_waf';
  label: string;
  live: boolean;
  detail: string;
}

export interface LiveFixVerificationReport {
  domainUrl: string;
  hostname: string;
  brandName: string;
  checkedAt: string;
  isShopify: boolean;
  detectedPlatform?: WebsitePlatformId;
  detectedPlatformLabel?: string;
  shopifyMcpStatus: ShopifyMcpStatus;
  agentsMdStatus: AgentsMdStatus;
  llmsTxtStatus: LlmsTxtStatus;
  robotsAiBotStatus: RobotsAiBotStatus;
  jsonLdCount: number;
  hasFaqSchema: boolean;
  crawlerReadability?: CrawlerReadabilityReport;
  appliedFixTypes: FixType[];
  checks: LiveFixCheckItem[];
}

function hasFaqPageJsonLd(jsonLdBlocks: Record<string, unknown>[]): boolean {
  return jsonLdBlocks.some((block) => {
    const rawType = block['@type'];
    if (typeof rawType === 'string') {
      return rawType.toLowerCase() === 'faqpage';
    }
    if (Array.isArray(rawType)) {
      return rawType.some((t) => String(t).toLowerCase() === 'faqpage');
    }
    return false;
  });
}

export function isFixTypeLiveOnDomain(
  fixType: FixType,
  probe: DomainHttpProbeResult,
  shopify: ShopifyInspectionResult
): boolean {
  switch (fixType) {
    case 'json_ld_schema':
      return probe.jsonLdBlocks.length >= 2;
    case 'llms_txt':
      return probe.llmsTxtStatus === 'present';
    case 'agents_md':
    case 'shopify_agents_liquid':
      return shopify.agentsMdStatus === 'custom_enriched';
    case 'fanout_faq_block':
      return hasFaqPageJsonLd(probe.jsonLdBlocks);
    case 'citation_outreach_brief':
      return false;
  }
}

export function computeVisibilityScore(params: {
  robotsAiBotStatus: RobotsAiBotStatus;
  llmsTxtStatus: LlmsTxtStatus;
  agentsMdStatus: AgentsMdStatus;
  jsonLdCount: number;
  isShopify: boolean;
  detectedPlatform?: WebsitePlatformId;
  detectedPlatformLabel?: string;
  shopifyMcpStatus: ShopifyMcpStatus;
  scanResults: EngineScanResult[];
}): number {
  let score = 0;

  // 1. Technical AI Crawler & WAF Access (up to 28 pts)
  const botsAllowedCount = [
    params.robotsAiBotStatus.GPTBot,
    params.robotsAiBotStatus['OAI-SearchBot'],
    params.robotsAiBotStatus.PerplexityBot,
    params.robotsAiBotStatus.ClaudeBot,
  ].filter(Boolean).length;

  score += botsAllowedCount * 5; // max 20
  if (!params.robotsAiBotStatus.waf_blocked) score += 8;

  // 2. On-Site Agent Protocol Readiness (up to 32 pts)
  if (params.llmsTxtStatus === 'present') score += 10;
  if (params.agentsMdStatus === 'custom_enriched') score += 12;
  else if (params.agentsMdStatus === 'default_boilerplate') score += 5;

  if (params.jsonLdCount >= 2) score += 10;
  else if (params.jsonLdCount === 1) score += 6;

  if (params.isShopify && params.shopifyMcpStatus === 'ucp_active') {
    score = Math.min(60, score + 4);
  }

  // 3. Multi-Engine Mention & Citation Rank Share (up to 40 pts)
  if (params.scanResults.length > 0) {
    let mentionPoints = 0;
    const maxPerScan = 40 / params.scanResults.length;
    for (const scan of params.scanResults) {
      if (scan.brandMentioned) {
        if (scan.citationRank === 1) mentionPoints += maxPerScan;
        else if (scan.citationRank === 2) mentionPoints += maxPerScan * 0.8;
        else mentionPoints += maxPerScan * 0.6;
      }
    }
    score += Math.round(mentionPoints);
  }

  return Math.max(5, Math.min(100, Math.round(score)));
}

function maskUrlForTeaser(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    return `https://${host}/••••••-locked-citation`;
  } catch {
    return 'https://••••••.com/locked-citation';
  }
}

const INTERSTITIAL_OR_ERROR_TITLE =
  /^(?:just a moment|attention required|access denied|forbidden|error\b|403\b|404\b|429\b|500\b|502\b|503\b|page not found|security check|vercel security checkpoint|bot verification|human verification|pardon our interruption|request blocked|please wait|redirecting|ddos-guard|cloudflare|verify you are|one moment, please|home$)|security checkpoint|access to this page has been denied/i;

const BRAND_JSONLD_TYPES = new Set([
  'organization',
  'corporation',
  'localbusiness',
  'store',
  'brand',
  'softwareapplication',
  'website',
]);

function extractJsonLdBrandCandidates(
  jsonLdBlocks: Record<string, unknown>[] | undefined
): string[] {
  if (!jsonLdBlocks || jsonLdBlocks.length === 0) return [];
  const names: string[] = [];
  for (const block of jsonLdBlocks) {
    const rawType = block['@type'];
    const types = Array.isArray(rawType)
      ? rawType.map((t) => String(t).toLowerCase())
      : typeof rawType === 'string'
        ? [rawType.toLowerCase()]
        : [];
    if (!types.some((t) => BRAND_JSONLD_TYPES.has(t))) continue;

    const rawName = typeof block.name === 'string' ? block.name.trim() : '';
    if (
      rawName.length >= 2 &&
      rawName.length <= 38 &&
      !INTERSTITIAL_OR_ERROR_TITLE.test(rawName)
    ) {
      names.push(rawName);
    }
  }
  return names;
}

export function extractBrandNameFromTitle(
  rawTitle: string | null | undefined,
  hostname: string,
  fallbackBrandName: string,
  jsonLdBlocks?: Record<string, unknown>[]
): string {
  const rootSlug = (hostname.toLowerCase().split('.')[0] ?? '').replace(
    /[^a-z0-9]/g,
    ''
  );
  const jsonLdNames = extractJsonLdBrandCandidates(jsonLdBlocks);

  if (rootSlug.length >= 3 && jsonLdNames.length > 0) {
    const exactSchema = jsonLdNames.find(
      (n) => n.toLowerCase().replace(/[^a-z0-9]/g, '') === rootSlug
    );
    if (exactSchema) return exactSchema;

    const closeSchema = jsonLdNames.find((n) => {
      const words = n.split(/\s+/).length;
      if (n.length > 32 || words > 4) return false;
      const slug = n.toLowerCase().replace(/[^a-z0-9]/g, '');
      return (
        slug.length >= 4 &&
        (slug.startsWith(rootSlug) || rootSlug.startsWith(slug))
      );
    });
    if (closeSchema) return closeSchema;
  }

  const trimmed = rawTitle?.trim() ?? '';
  if (!trimmed || INTERSTITIAL_OR_ERROR_TITLE.test(trimmed)) {
    const schemaFallback = jsonLdNames.find(
      (n) => n.length <= 32 && n.split(/\s+/).length <= 4
    );
    return schemaFallback ?? fallbackBrandName;
  }

  const segments = trimmed
    .split(/\s*[|–—·•:]\s*|\s+-\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !INTERSTITIAL_OR_ERROR_TITLE.test(s));

  if (segments.length === 0) {
    const schemaFallback = jsonLdNames.find(
      (n) => n.length <= 32 && n.split(/\s+/).length <= 4
    );
    return schemaFallback ?? fallbackBrandName;
  }

  if (rootSlug.length >= 3) {
    // 1. Exact alphanumeric match against domain root (e.g. "Siege Media" <-> siegemedia.com)
    const exactMatch = segments.find((seg) => {
      if (seg.length > 38) return false;
      const segSlug = seg.toLowerCase().replace(/[^a-z0-9]/g, '');
      return segSlug === rootSlug;
    });
    if (exactMatch) return exactMatch;

    // 2. Prefix/containment match with concise brand length (<= 32 chars, <= 4 words)
    const closeMatch = segments.find((seg) => {
      const wordCount = seg.split(/\s+/).length;
      if (seg.length > 32 || wordCount > 4) return false;
      const segSlug = seg.toLowerCase().replace(/[^a-z0-9]/g, '');
      return (
        segSlug.length >= 4 &&
        (segSlug.startsWith(rootSlug) || rootSlug.startsWith(segSlug))
      );
    });
    if (closeMatch) return closeMatch;
  }

  const first = segments[0]!;
  const firstWords = first.split(/\s+/).length;
  if (first.length <= 32 && firstWords <= 4) {
    return first;
  }

  const schemaFallback = jsonLdNames.find(
    (n) => n.length <= 32 && n.split(/\s+/).length <= 4
  );
  return schemaFallback ?? fallbackBrandName;
}

export function buildAgencyPitchPayload(params: {
  brandName: string;
  hostname?: string;
  robotsAiBotStatus: RobotsAiBotStatus;
  llmsTxtStatus: LlmsTxtStatus;
  agentsMdStatus: AgentsMdStatus;
  isShopify: boolean;
  detectedPlatform?: WebsitePlatformId;
  detectedPlatformLabel?: string;
  shopifyMcpStatus: ShopifyMcpStatus;
  jsonLdCount: number;
  crawlerReadability?: CrawlerReadabilityReport;
  scanResults: EngineScanResult[];
  allHallucinations: HallucinationDetail[];
}): PitchSummaryPayload {
  const topGaps: string[] = [];

  if (params.crawlerReadability?.status === 'csr_js_trap') {
    topGaps.push(
      `Client-side JavaScript rendering leaves only ${params.crawlerReadability.visibleWordCount} non-JS words visible to AI search crawlers.`
    );
  }
  if (params.jsonLdCount === 0) {
    topGaps.push('Homepage lacks structured JSON-LD Organization, FAQPage, and Offer entity graphs.');
  } else if (params.jsonLdCount < 2) {
    topGaps.push('Homepage outputs partial JSON-LD without commercial FAQPage or Offer pricing graphs.');
  }
  if (params.robotsAiBotStatus.waf_blocked || !params.robotsAiBotStatus.PerplexityBot) {
    topGaps.push(
      'AI retrieval crawlers (PerplexityBot / GPTBot) encounter edge WAF challenges or robots.txt restrictions.'
    );
  }
  if (params.isShopify && params.agentsMdStatus === 'default_boilerplate') {
    topGaps.push(
      'Storefront serves generic Shopify boilerplate /agents.md without verified brand pricing or shipping exclusions.'
    );
  } else if (params.isShopify && params.agentsMdStatus === 'missing') {
    topGaps.push('Missing Shopify /agents.md agent interaction and hallucination guardrail file.');
  }
  if (params.llmsTxtStatus === 'missing') {
    topGaps.push('Missing /llms.txt machine-readable entity and pricing summary.');
  }
  if (!params.isShopify && params.agentsMdStatus === 'missing' && topGaps.length < 2) {
    topGaps.push('Third-party comparison threads outrank direct domain pages across commercial AI fanout queries.');
  }
  if (topGaps.length === 0) {
    topGaps.push(
      'Third-party comparison threads outrank direct domain pages across commercial AI fanout queries.'
    );
  }

  const GENERIC_RIVAL_PLACEHOLDER =
    /^(?:reddit\.com buyer threads|editorial comparison guides|category directories|category peers(?: & review directories)?|review directories|top\s+.+\s+category peer(?:\s*#\d+)?)$/i;

  const normalizeRivalKey = (label: string): string =>
    label
      .toLowerCase()
      .replace(/^www\./, '')
      .replace(/\.[a-z]{2,}(?:\.[a-z]{2})?$/, '')
      .replace(/(?:app|hq|labs|co|inc)$/i, '')
      .replace(/[^a-z0-9]/g, '');

  const liveRaw = params.scanResults
    .filter((s) => s.fanoutTelemetryType !== 'mock_fixture')
    .flatMap((s) => s.competitorsMentioned);
  const specificLive = liveRaw.filter(
    (r) => r.trim().length > 0 && !GENERIC_RIVAL_PLACEHOLDER.test(r.trim())
  );
  const fallbackRaw = params.scanResults
    .filter((s) => s.fanoutTelemetryType === 'mock_fixture')
    .flatMap((s) => s.competitorsMentioned)
    .filter(
      (r) => r.trim().length > 0 && !GENERIC_RIVAL_PLACEHOLDER.test(r.trim())
    );

  const candidateRivals =
    specificLive.length > 0 ? specificLive : fallbackRaw;

  const seenRivalKeys = new Set<string>();
  const competitorsWinning: string[] = [];
  // Prefer human-cased brand names ahead of lowercase hostnames when deduplicating
  const orderedCandidates = [
    ...candidateRivals.filter((r) => !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(r.trim())),
    ...candidateRivals.filter((r) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(r.trim())),
  ];
  for (const raw of orderedCandidates) {
    const cleaned = raw.trim();
    const key = normalizeRivalKey(cleaned) || cleaned.toLowerCase();
    if (!key || seenRivalKeys.has(key)) continue;
    seenRivalKeys.add(key);
    competitorsWinning.push(cleaned);
    if (competitorsWinning.length >= 5) break;
  }

  const recommendedFixes: string[] = [
    'Publish syntax-validated Organization + FAQPage JSON-LD schema.',
    params.isShopify
      ? 'Deploy custom Shopify agents.md.liquid referencing /api/ucp/mcp.'
      : 'Publish canonical /agents.md and /llms.txt truth files at domain root.',
    'Place factual brand specs on top third-party URLs currently citing competitors.',
  ];

  const cleanHost = params.hostname
    ? params.hostname
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0] ?? ''
    : '';

  const totalScans = params.scanResults.length;
  const mentionedScans = params.scanResults.filter(
    (s) => s.brandMentioned
  ).length;
  const citedScans = params.scanResults.filter((s) => {
    if (cleanHost) {
      return s.citedSourceUrls.some((rawUrl) => {
        try {
          const h = new URL(rawUrl.trim()).hostname
            .replace(/^www\./, '')
            .toLowerCase();
          return h === cleanHost || h.endsWith(`.${cleanHost}`);
        } catch {
          return false;
        }
      });
    }
    return s.brandMentioned && s.citedSourceUrls.length > 0;
  }).length;

  const mentionRatePct =
    totalScans > 0 ? Math.round((mentionedScans / totalScans) * 100) : 0;
  const citationRatePct =
    totalScans > 0 ? Math.round((citedScans / totalScans) * 100) : 0;

  const sentiment = summarizeBrandSentimentAndSov({
    brandName: params.brandName,
    snapshots: params.scanResults,
  });

  const rankedSources = rankCitationGapSources({
    targetHostname: cleanHost,
    snapshots: params.scanResults,
  });

  const resolvedPlatform: WebsitePlatformId = params.isShopify
    ? 'shopify'
    : params.detectedPlatform ?? 'nextjs_custom';
  const resolvedPlatformMeta = getWebsitePlatformMeta(resolvedPlatform);
  const resolvedPlatformLabel =
    params.detectedPlatformLabel ?? resolvedPlatformMeta.displayName;
  const hostDisplay = cleanHost || params.brandName;

  const businessImpactItems: NonNullable<
    PitchSummaryPayload['business_impact_items']
  > = [];

  if (
    params.robotsAiBotStatus.waf_blocked ||
    !params.robotsAiBotStatus.GPTBot ||
    !params.robotsAiBotStatus.PerplexityBot
  ) {
    businessImpactItems.push({
      badgeLabel: 'FIX FIRST · AI BLOCKED',
      severity: 'fix_first',
      whatIsWrong: `Firewall or robots.txt rules on ${hostDisplay} block AI search crawlers from reading key pages.`,
      whyItMatters:
        'When ChatGPT or Perplexity cannot open your site, they omit your business from buyer shortlists or pull outdated details from third-party directories.',
      howToFix:
        'Allow GPTBot, OAI-SearchBot, PerplexityBot, and ClaudeBot on public pages inside robots.txt and firewall rules.',
    });
  }

  if (params.crawlerReadability?.status === 'csr_js_trap') {
    businessImpactItems.push({
      badgeLabel: 'FIX FIRST · BLANK TO AI BOTS',
      severity: 'fix_first',
      whatIsWrong: `AI crawlers only extract ${params.crawlerReadability.visibleWordCount} visible words on ${hostDisplay} because core text relies on browser JavaScript.`,
      whyItMatters:
        'Fast AI crawlers skip heavy client-side scripts, making your products, services, and pricing appear blank during retrieval.',
      howToFix:
        'Expose core headings, offers, pricing, and FAQs directly in server-rendered HTML and structured schema.',
    });
  }

  if (params.allHallucinations.length > 0) {
    businessImpactItems.push({
      badgeLabel: `FIX FIRST · ${params.allHallucinations.length} WRONG AI CLAIM${
        params.allHallucinations.length === 1 ? '' : 'S'
      }`,
      severity: 'fix_first',
      whatIsWrong: `AI answer engines are quoting inaccurate pricing, shipping, or service claims about ${params.brandName}.`,
      whyItMatters:
        'Buyers comparing options in ChatGPT or Gemini bounce to a rival when AI states wrong prices or claims you lack a service you offer.',
      howToFix: `Publish verified pricing and explicit exclusions via JSON-LD and ${
        resolvedPlatformMeta.supportsRootStaticFiles
          ? '/agents.md'
          : 'an /ai-facts page linked in <head>'
      }.`,
    });
  }

  if (
    params.jsonLdCount < 2 ||
    params.llmsTxtStatus === 'missing' ||
    params.agentsMdStatus !== 'custom_enriched'
  ) {
    businessImpactItems.push({
      badgeLabel: 'MISSING AI FACT FILES',
      severity: businessImpactItems.length === 0 ? 'fix_first' : 'high_impact',
      whatIsWrong: `${hostDisplay} is missing structured AI fact-sheet files (JSON-LD entity/FAQ schema, /llms.txt, or custom /agents.md).`,
      whyItMatters:
        'Without machine-readable pricing and FAQ files, AI assistants guess what you sell instead of citing your business with confidence.',
      howToFix: `Deploy validated JSON-LD and AI fact files (${resolvedPlatformMeta.quickWhereToPasteSummary}).`,
    });
  }

  if (competitorsWinning.length > 0) {
    businessImpactItems.push({
      badgeLabel: 'WIN BUYER SHORTLISTS',
      severity: 'high_impact',
      whatIsWrong: `AI engines recommend ${competitorsWinning.slice(0, 3).join(', ')} when buyers compare options in your category.`,
      whyItMatters:
        'AI-referred visitors convert at 14.2%–15.9% vs. 1.76%–2.8% for traditional organic search, and AI usually names only 2–3 businesses per prompt.',
      howToFix: `Publish a structured "${params.brandName} vs. ${competitorsWinning[0]}" comparison table and place verified specs on cited review sources.`,
    });
  } else {
    businessImpactItems.push({
      badgeLabel: 'WIN BUYER SHORTLISTS',
      severity: 'high_impact',
      whatIsWrong: `AI engines did not cite ${hostDisplay} directly as a primary source on commercial buyer queries.`,
      whyItMatters:
        'AI-referred visitors convert at 14.2%–15.9% vs. 1.76%–2.8% for traditional organic search, and AI usually names only 2–3 businesses per prompt.',
      howToFix:
        'Publish a structured comparison page against your top 2 direct category competitors and verify Entity, FAQPage, and Offer JSON-LD.',
    });
  }

  return {
    top_gaps: topGaps.slice(0, 4),
    competitors_winning: competitorsWinning,
    hallucination_examples: params.allHallucinations.slice(0, 3),
    recommended_fixes: recommendedFixes,
    mention_rate_pct: mentionRatePct,
    citation_rate_pct: citationRatePct,
    sentiment_framing: sentiment.dominantFraming,
    sentiment_score: sentiment.sentimentScore,
    head_to_head_sov: sentiment.headToHeadSov,
    detected_platform: resolvedPlatform,
    detected_platform_label: resolvedPlatformLabel,
    business_impact_items: businessImpactItems.slice(0, 4),
    top_citation_sources: rankedSources.slice(0, 4).map((src) => ({
      sourceHost: src.sourceHost,
      sourceCategoryLabel: src.sourceCategoryLabel,
      ownership: src.ownership,
      recommendedAction: src.recommendedAction,
    })),
    ...(params.crawlerReadability
      ? {
          crawler_readability_status: params.crawlerReadability.status,
          crawler_signal_pct: params.crawlerReadability.signalToHtmlPct,
        }
      : {}),
  };
}

async function resolveProbeAndShopify(
  domainInput: string,
  rawEnv?: RawEnvInput,
  skipDirectHttpProbe?: boolean
): Promise<{
  env: ReturnType<typeof resolveCoreGeoEnv>;
  probe: DomainHttpProbeResult;
  shopify: ShopifyInspectionResult;
  brandName: string;
}> {
  const env = resolveCoreGeoEnv(rawEnv);
  const normalized = normalizePublicDomain(domainInput);

  // Check if offline/mock Patient Zero store fallback is needed when network is unreachable or skipped (MV3 sandbox)
  const fixture = PATIENT_ZERO_DOMAINS.find((d) =>
    matchesPublicHostname(d.domain_url, normalized.hostname)
  );

  if (skipDirectHttpProbe) {
    const sandboxProbe: DomainHttpProbeResult = {
      domain: normalized,
      reachable: Boolean(fixture),
      httpStatus: fixture ? 200 : null,
      title: fixture?.brand_name ?? normalized.inferredBrandName,
      metaDescription: fixture?.brand_truth_sheet.core_offering ?? null,
      jsonLdBlocks: [],
      robotsAiBotStatus: fixture
        ? structuredClone(fixture.robots_ai_bot_status)
        : {
            GPTBot: true,
            'OAI-SearchBot': true,
            PerplexityBot: true,
            ClaudeBot: true,
            'Google-Extended': true,
            waf_blocked: false,
          },
      llmsTxtStatus: fixture?.llms_txt_status ?? 'missing',
      llmsTxtExcerpt: null,
      agentsMdRaw: null,
      agentsMdInitialStatus: fixture?.agents_md_status ?? 'missing',
      htmlSignalsShopify: fixture?.is_shopify ?? false,
      extractedPriceMentions: [],
      extractedShippingMentions: fixture
        ? [fixture.brand_truth_sheet.shipping_or_service_area]
        : [],
    };

    const sandboxShopify: ShopifyInspectionResult = {
      isShopify: fixture?.is_shopify ?? false,
      shopifyMcpStatus: fixture?.shopify_mcp_status ?? 'unavailable',
      activeMcpEndpoint:
        fixture?.shopify_mcp_status === 'ucp_active'
          ? `${normalized.origin}/api/ucp/mcp`
          : fixture?.shopify_mcp_status === 'legacy_mcp_active'
            ? `${normalized.origin}/api/mcp`
            : null,
      exposedMcpTools: fixture?.is_shopify
        ? ['search_shop_catalog', 'get_shop_policies']
        : [],
      agentsMdStatus: fixture?.agents_md_status ?? 'missing',
      catalogSkus: [],
      priceRangeSummary:
        fixture?.brand_truth_sheet.verified_pricing_summary ?? null,
    };

    return {
      env,
      probe: sandboxProbe,
      shopify: sandboxShopify,
      brandName: fixture?.brand_name ?? normalized.inferredBrandName,
    };
  }

  const liveProbe = await probeDomainHttpReadiness(domainInput, env);

  if (!liveProbe.reachable && fixture && env.providerMode === 'mock') {
    const fallbackProbe: DomainHttpProbeResult = {
      domain: normalized,
      reachable: true,
      httpStatus: 200,
      title: fixture.brand_name,
      metaDescription: fixture.brand_truth_sheet.core_offering,
      jsonLdBlocks: [],
      robotsAiBotStatus: structuredClone(fixture.robots_ai_bot_status),
      llmsTxtStatus: fixture.llms_txt_status,
      llmsTxtExcerpt: null,
      agentsMdRaw: null,
      agentsMdInitialStatus: fixture.agents_md_status,
      htmlSignalsShopify: fixture.is_shopify,
      extractedPriceMentions: [],
      extractedShippingMentions: [
        fixture.brand_truth_sheet.shipping_or_service_area,
      ],
    };

    const fallbackShopify: ShopifyInspectionResult = {
      isShopify: fixture.is_shopify,
      shopifyMcpStatus: fixture.shopify_mcp_status,
      activeMcpEndpoint:
        fixture.shopify_mcp_status === 'ucp_active'
          ? `${normalized.origin}/api/ucp/mcp`
          : fixture.shopify_mcp_status === 'legacy_mcp_active'
            ? `${normalized.origin}/api/mcp`
            : null,
      exposedMcpTools: ['search_shop_catalog', 'get_shop_policies'],
      agentsMdStatus: fixture.agents_md_status,
      catalogSkus: [],
      priceRangeSummary: fixture.brand_truth_sheet.verified_pricing_summary,
    };

    return {
      env,
      probe: fallbackProbe,
      shopify: fallbackShopify,
      brandName: fixture.brand_name,
    };
  }

  const shopify = await inspectShopifyStorefront(liveProbe);

  // If running in mock mode for a Patient Zero store and live site had generic state, preserve deterministic demo richness
  if (env.providerMode === 'mock' && fixture) {
    liveProbe.robotsAiBotStatus = structuredClone(fixture.robots_ai_bot_status);
    shopify.isShopify = fixture.is_shopify;
    if (shopify.shopifyMcpStatus === 'unavailable') {
      shopify.shopifyMcpStatus = fixture.shopify_mcp_status;
      shopify.activeMcpEndpoint =
        fixture.shopify_mcp_status === 'ucp_active'
          ? `${normalized.origin}/api/ucp/mcp`
          : `${normalized.origin}/api/mcp`;
    }
    if (shopify.agentsMdStatus === 'missing') {
      shopify.agentsMdStatus = fixture.agents_md_status;
    }
  }

  const brandName =
    (env.providerMode === 'mock' ? fixture?.brand_name : undefined) ??
    extractBrandNameFromTitle(
      liveProbe.title,
      normalized.hostname,
      normalized.inferredBrandName,
      liveProbe.jsonLdBlocks
    );

  return { env, probe: liveProbe, shopify, brandName };
}

export async function runDomainReadinessScan(
  domainInput: string,
  rawEnv?: RawEnvInput
): Promise<ReadinessScanSummary> {
  const { env, probe, shopify, brandName } = await resolveProbeAndShopify(
    domainInput,
    rawEnv
  );

  const truthSheet = autoDraftBrandTruthSheet(probe, shopify);
  const fixture = PATIENT_ZERO_DOMAINS.find((d) =>
    matchesPublicHostname(d.domain_url, probe.domain.hostname)
  );
  const prompts = generateDefaultPromptsForDomain(
    probe.domain,
    brandName,
    truthSheet.core_offering,
    shopify.isShopify
  );

  const useUnbrandedDiscovery =
    env.providerMode === 'live' || !fixture;
  const firstPrompt = useUnbrandedDiscovery
    ? generateUnbrandedDiscoveryPrompt(
        probe.domain,
        brandName,
        truthSheet.core_offering,
        shopify.isShopify
      )
    : prompts[0] ?? `${brandName} reviews and pricing`;
  let teaserEngines: AiEngine[] = ['chatgpt'];
  if (env.providerMode === 'live') {
    const configuredLive: AiEngine[] = [];
    if (env.perplexityApiKey) configuredLive.push('perplexity');
    if (env.openaiApiKey) configuredLive.push('chatgpt');
    if (env.geminiApiKey) configuredLive.push('gemini');
    if (configuredLive.length > 0) {
      teaserEngines = [configuredLive[0]!];
    }
  }

  const [initialTeaserScans, siteHealth] = await Promise.all([
    runMultiEnginePromptScan({
      prompts: [firstPrompt],
      engines: teaserEngines,
      domain: probe.domain,
      brandName,
      truthSheet,
      env,
    }),
    crawlDomainSiteHealth({
      domainInput: probe.domain.origin,
      mode: 'quick',
      skipNetwork: env.providerMode === 'mock' && Boolean(fixture),
    }).catch(() => undefined),
  ]);
  let teaserScans = initialTeaserScans;

  if (
    env.providerMode === 'live' &&
    teaserScans[0]?.fanoutTelemetryType === 'mock_fixture'
  ) {
    const fallbackOrder: AiEngine[] = ['chatgpt', 'gemini', 'perplexity'];
    for (const candidate of fallbackOrder) {
      if (candidate === teaserEngines[0]) continue;
      const hasKey =
        (candidate === 'chatgpt' && Boolean(env.openaiApiKey)) ||
        (candidate === 'gemini' && Boolean(env.geminiApiKey)) ||
        (candidate === 'perplexity' && Boolean(env.perplexityApiKey));
      if (!hasKey) continue;

      const retry = await runMultiEnginePromptScan({
        prompts: [firstPrompt],
        engines: [candidate],
        domain: probe.domain,
        brandName,
        truthSheet,
        env,
      });
      if (retry[0] && retry[0].fanoutTelemetryType !== 'mock_fixture') {
        teaserScans = retry;
        break;
      }
    }
  }

  const sample = teaserScans[0]!;
  const allHallucinations = teaserScans.flatMap((s) => s.hallucinationDetails);

  const visibilityScore =
    env.providerMode === 'mock' && fixture
      ? fixture.visibility_score
      : computeVisibilityScore({
          robotsAiBotStatus: probe.robotsAiBotStatus,
          llmsTxtStatus: probe.llmsTxtStatus,
          agentsMdStatus: shopify.agentsMdStatus,
          jsonLdCount: probe.jsonLdBlocks.length,
          isShopify: shopify.isShopify,
          shopifyMcpStatus: shopify.shopifyMcpStatus,
          scanResults: teaserScans,
        });

  const accuracyScore =
    env.providerMode === 'mock' && fixture
      ? fixture.accuracy_score
      : computeAccuracyScore(allHallucinations);

  const vertical = classifyIndustryVertical({
    hostname: probe.domain.hostname,
    brandName,
    coreOffering: truthSheet.core_offering,
    serviceArea: truthSheet.shipping_or_service_area,
    isShopify: shopify.isShopify,
  });

  return {
    domainUrl: probe.domain.origin,
    hostname: probe.domain.hostname,
    brandName,
    industryVertical: vertical.industryVertical,
    visibilityScore,
    accuracyScore,
    isShopify: shopify.isShopify,
    detectedPlatform: shopify.isShopify
      ? 'shopify'
      : probe.detectedPlatform ?? 'nextjs_custom',
    detectedPlatformLabel: getWebsitePlatformMeta(
      shopify.isShopify ? 'shopify' : probe.detectedPlatform ?? 'nextjs_custom'
    ).displayName,
    shopifyMcpStatus: shopify.shopifyMcpStatus,
    agentsMdStatus: shopify.agentsMdStatus,
    llmsTxtStatus: probe.llmsTxtStatus,
    robotsAiBotStatus: probe.robotsAiBotStatus,
    jsonLdCount: probe.jsonLdBlocks.length,
    jsonLdReadiness: inspectJsonLdAiReadiness(probe.jsonLdBlocks),
    crawlerReadability:
      probe.crawlerReadability ??
      analyzeCrawlerHtmlReadability(
        `<main><h1>${brandName}</h1><p>${truthSheet.core_offering} ${truthSheet.verified_pricing_summary} ${truthSheet.shipping_or_service_area}</p></main>`.repeat(
          3
        )
      ),
    ...(siteHealth ? { siteHealth } : {}),
    samplePromptResult: {
      promptText: sample.promptText,
      aiEngine: sample.aiEngine,
      brandMentioned: sample.brandMentioned,
      competitorsMentioned: sample.competitorsMentioned,
      citedSourceUrlsBlurred: (() => {
        const seenHosts = new Set<string>();
        const deduped: string[] = [];
        for (const rawUrl of sample.citedSourceUrls) {
          const masked = maskUrlForTeaser(rawUrl);
          const hostKey = masked.split('/••••••')[0]?.toLowerCase() ?? masked;
          if (seenHosts.has(hostKey)) continue;
          seenHosts.add(hostKey);
          deduped.push(masked);
        }
        return deduped;
      })(),
      hallucinationDetected: sample.hallucinationDetected,
      fanoutTelemetryType: sample.fanoutTelemetryType,
      decompiledFanoutQueries: sample.decompiledFanoutQueries.slice(0, 3),
    },
    upgradeUrl: `${env.appUrl}/pricing?domain=${encodeURIComponent(
      probe.domain.hostname
    )}`,
  };
}

export async function runFullGeoAudit(options: {
  domainInput: string;
  customBrandName?: string;
  customPrompts?: string[];
  customTruthSheet?: BrandTruthSheet;
  rawEnv?: RawEnvInput;
  skipDirectHttpProbe?: boolean;
  priorLiveSnapshots?: EngineScanResult[];
}): Promise<FullGeoAuditResult> {
  const { env, probe, shopify, brandName: detectedBrand } =
    await resolveProbeAndShopify(
      options.domainInput,
      options.rawEnv,
      options.skipDirectHttpProbe
    );

  const brandName = options.customBrandName?.trim() || detectedBrand;
  const brandTruthSheet =
    options.customTruthSheet ?? autoDraftBrandTruthSheet(probe, shopify);

  const trackedPrompts =
    options.customPrompts && options.customPrompts.length > 0
      ? options.customPrompts
      : generateDefaultPromptsForDomain(
          probe.domain,
          brandName,
          brandTruthSheet.core_offering,
          shopify.isShopify
        );

  const scanResults = await runMultiEnginePromptScan({
    prompts: trackedPrompts,
    engines: ['chatgpt', 'gemini', 'perplexity'],
    domain: probe.domain,
    brandName,
    truthSheet: brandTruthSheet,
    env,
    priorLiveSnapshots: options.priorLiveSnapshots,
  });

  const allHallucinations = scanResults.flatMap((s) => s.hallucinationDetails);

  const fixture = PATIENT_ZERO_DOMAINS.find((d) =>
    matchesPublicHostname(d.domain_url, probe.domain.hostname)
  );

  const visibilityScore =
    env.providerMode === 'mock' && fixture && !options.customPrompts
      ? fixture.visibility_score
      : computeVisibilityScore({
          robotsAiBotStatus: probe.robotsAiBotStatus,
          llmsTxtStatus: probe.llmsTxtStatus,
          agentsMdStatus: shopify.agentsMdStatus,
          jsonLdCount: probe.jsonLdBlocks.length,
          isShopify: shopify.isShopify,
          shopifyMcpStatus: shopify.shopifyMcpStatus,
          scanResults,
        });

  const accuracyScore =
    env.providerMode === 'mock' && fixture && !options.customTruthSheet
      ? fixture.accuracy_score
      : computeAccuracyScore(allHallucinations);

  const fixes = generateGeoFixBundle({
    domain: probe.domain,
    brandName,
    truthSheet: brandTruthSheet,
    shopify,
    scanResults,
  });

  const pitchSummaryPayload = buildAgencyPitchPayload({
    brandName,
    hostname: probe.domain.hostname,
    robotsAiBotStatus: probe.robotsAiBotStatus,
    llmsTxtStatus: probe.llmsTxtStatus,
    agentsMdStatus: shopify.agentsMdStatus,
    isShopify: shopify.isShopify,
    detectedPlatform: shopify.isShopify
      ? 'shopify'
      : probe.detectedPlatform ?? 'nextjs_custom',
    detectedPlatformLabel: getWebsitePlatformMeta(
      shopify.isShopify ? 'shopify' : probe.detectedPlatform ?? 'nextjs_custom'
    ).displayName,
    shopifyMcpStatus: shopify.shopifyMcpStatus,
    jsonLdCount: probe.jsonLdBlocks.length,
    crawlerReadability: probe.crawlerReadability,
    scanResults,
    allHallucinations,
  });

  const vertical = classifyIndustryVertical({
    hostname: probe.domain.hostname,
    brandName,
    coreOffering: brandTruthSheet.core_offering,
    serviceArea: brandTruthSheet.shipping_or_service_area,
    isShopify: shopify.isShopify,
  });

  return {
    domainUrl: probe.domain.origin,
    hostname: probe.domain.hostname,
    brandName,
    industryVertical: vertical.industryVertical,
    visibilityScore,
    accuracyScore,
    probe,
    shopify,
    brandTruthSheet,
    trackedPrompts,
    scanResults,
    allHallucinations,
    fixes,
    pitchSummaryPayload,
  };
}

export async function verifyLiveFixDeployment(
  domainInput: string,
  rawEnv?: RawEnvInput
): Promise<LiveFixVerificationReport> {
  const env = resolveCoreGeoEnv(rawEnv);
  const normalized = normalizePublicDomain(domainInput);
  const liveProbe = await probeDomainHttpReadiness(domainInput, env);
  const fixture = PATIENT_ZERO_DOMAINS.find((d) =>
    matchesPublicHostname(d.domain_url, normalized.hostname)
  );

  let probe = liveProbe;
  let shopify: ShopifyInspectionResult;

  if (!liveProbe.reachable && fixture) {
    probe = {
      domain: normalized,
      reachable: true,
      httpStatus: 200,
      title: fixture.brand_name,
      metaDescription: fixture.brand_truth_sheet.core_offering,
      jsonLdBlocks: [],
      robotsAiBotStatus: structuredClone(fixture.robots_ai_bot_status),
      llmsTxtStatus: fixture.llms_txt_status,
      llmsTxtExcerpt: null,
      agentsMdRaw: null,
      agentsMdInitialStatus: fixture.agents_md_status,
      htmlSignalsShopify: fixture.is_shopify,
      extractedPriceMentions: [],
      extractedShippingMentions: [
        fixture.brand_truth_sheet.shipping_or_service_area,
      ],
    };
    shopify = {
      isShopify: fixture.is_shopify,
      shopifyMcpStatus: fixture.shopify_mcp_status,
      activeMcpEndpoint:
        fixture.shopify_mcp_status === 'ucp_active'
          ? `${normalized.origin}/api/ucp/mcp`
          : fixture.shopify_mcp_status === 'legacy_mcp_active'
            ? `${normalized.origin}/api/mcp`
            : null,
      exposedMcpTools: ['search_shop_catalog', 'get_shop_policies'],
      agentsMdStatus: fixture.agents_md_status,
      catalogSkus: [],
      priceRangeSummary: fixture.brand_truth_sheet.verified_pricing_summary,
    };
  } else {
    shopify = await inspectShopifyStorefront(liveProbe);
  }

  const brandName =
    fixture?.brand_name ??
    extractBrandNameFromTitle(
      probe.title,
      normalized.hostname,
      normalized.inferredBrandName,
      probe.jsonLdBlocks
    );

  const candidateTypes: FixType[] = [
    'json_ld_schema',
    'llms_txt',
    'agents_md',
    'shopify_agents_liquid',
    'fanout_faq_block',
  ];
  const appliedFixTypes = candidateTypes.filter((t) =>
    isFixTypeLiveOnDomain(t, probe, shopify)
  );
  const hasFaqSchema = hasFaqPageJsonLd(probe.jsonLdBlocks);

  const crawlersOpen =
    !probe.robotsAiBotStatus.waf_blocked &&
    probe.robotsAiBotStatus.GPTBot &&
    probe.robotsAiBotStatus['OAI-SearchBot'] &&
    probe.robotsAiBotStatus.PerplexityBot &&
    probe.robotsAiBotStatus.ClaudeBot;

  const checks: LiveFixCheckItem[] = [
    {
      id: 'json_ld',
      label: 'JSON-LD Entity + FAQ Graph',
      live: probe.jsonLdBlocks.length >= 2,
      detail:
        probe.jsonLdBlocks.length >= 2
          ? `${probe.jsonLdBlocks.length} schema.org nodes live${hasFaqSchema ? ' (includes FAQPage)' : ''}`
          : probe.jsonLdBlocks.length === 1
            ? '1 schema.org node found — add FAQPage graph'
            : 'No application/ld+json blocks detected on homepage',
    },
    {
      id: 'llms_txt',
      label: 'Canonical /llms.txt',
      live: probe.llmsTxtStatus === 'present',
      detail:
        probe.llmsTxtStatus === 'present'
          ? 'HTTP 200 Markdown index verified at /llms.txt'
          : 'Missing or soft-404 at /llms.txt',
    },
    {
      id: 'agents_md',
      label: shopify.isShopify
        ? 'Shopify /agents.md & AI Facts'
        : 'Canonical /agents.md',
      live: shopify.agentsMdStatus === 'custom_enriched',
      detail:
        shopify.agentsMdStatus === 'custom_enriched'
          ? 'Custom brand truth & pricing verified'
          : shopify.agentsMdStatus === 'default_boilerplate'
            ? 'Generic platform boilerplate — publish custom truth override'
            : 'No /agents.md or alternate Markdown link detected',
    },
    {
      id: 'crawler_waf',
      label: 'AI Bot & Edge WAF Access',
      live: crawlersOpen,
      detail: crawlersOpen
        ? 'GPTBot, OAI-SearchBot, PerplexityBot & ClaudeBot allowed (HTTP 200)'
        : probe.robotsAiBotStatus.waf_blocked
          ? 'Edge WAF challenge (403/429) blocking simulated AI bots'
          : 'One or more AI crawlers disallowed in robots.txt',
    },
  ];

  return {
    domainUrl: probe.domain.origin,
    hostname: probe.domain.hostname,
    brandName,
    checkedAt: new Date().toISOString(),
    isShopify: shopify.isShopify,
    detectedPlatform: shopify.isShopify
      ? 'shopify'
      : probe.detectedPlatform ?? 'nextjs_custom',
    detectedPlatformLabel: getWebsitePlatformMeta(
      shopify.isShopify ? 'shopify' : probe.detectedPlatform ?? 'nextjs_custom'
    ).displayName,
    shopifyMcpStatus: shopify.shopifyMcpStatus,
    agentsMdStatus: shopify.agentsMdStatus,
    llmsTxtStatus: probe.llmsTxtStatus,
    robotsAiBotStatus: probe.robotsAiBotStatus,
    jsonLdCount: probe.jsonLdBlocks.length,
    hasFaqSchema,
    crawlerReadability: probe.crawlerReadability,
    appliedFixTypes,
    checks,
  };
}

export function buildLiveFixVerificationFromSummary(
  summary: ReadinessScanSummary
): LiveFixVerificationReport {
  const jsonLdLive = summary.jsonLdCount >= 2;
  const llmsLive = summary.llmsTxtStatus === 'present';
  const agentsLive = summary.agentsMdStatus === 'custom_enriched';
  const crawlersOpen =
    !summary.robotsAiBotStatus.waf_blocked &&
    summary.robotsAiBotStatus.GPTBot &&
    summary.robotsAiBotStatus['OAI-SearchBot'] &&
    summary.robotsAiBotStatus.PerplexityBot &&
    summary.robotsAiBotStatus.ClaudeBot;

  const appliedFixTypes: FixType[] = [];
  if (jsonLdLive) {
    appliedFixTypes.push('json_ld_schema', 'fanout_faq_block');
  }
  if (llmsLive) {
    appliedFixTypes.push('llms_txt');
  }
  if (agentsLive) {
    appliedFixTypes.push(
      summary.isShopify ? 'shopify_agents_liquid' : 'agents_md'
    );
  }

  const resolvedPlatform: WebsitePlatformId = summary.isShopify
    ? 'shopify'
    : summary.detectedPlatform ?? 'nextjs_custom';
  const resolvedPlatformLabel =
    summary.detectedPlatformLabel ??
    getWebsitePlatformMeta(resolvedPlatform).displayName;

  const checks: LiveFixCheckItem[] = [
    {
      id: 'json_ld',
      label: 'JSON-LD Entity + FAQ Graph',
      live: jsonLdLive,
      detail: jsonLdLive
        ? `${summary.jsonLdCount} schema.org nodes live`
        : summary.jsonLdCount === 1
          ? '1 schema.org node found — add FAQPage graph'
          : 'No application/ld+json blocks detected on homepage',
    },
    {
      id: 'llms_txt',
      label: 'Canonical /llms.txt',
      live: llmsLive,
      detail: llmsLive
        ? 'HTTP 200 Markdown index verified at /llms.txt'
        : 'Missing or soft-404 at /llms.txt',
    },
    {
      id: 'agents_md',
      label: summary.isShopify
        ? 'Shopify /agents.md & AI Facts'
        : 'Canonical /agents.md',
      live: agentsLive,
      detail: agentsLive
        ? 'Custom brand truth & pricing verified'
        : summary.agentsMdStatus === 'default_boilerplate'
          ? 'Generic platform boilerplate — publish custom truth override'
          : 'No /agents.md or alternate Markdown link detected',
    },
    {
      id: 'crawler_waf',
      label: 'AI Bot & Edge WAF Access',
      live: crawlersOpen,
      detail: crawlersOpen
        ? 'GPTBot, OAI-SearchBot, PerplexityBot & ClaudeBot allowed (HTTP 200)'
        : summary.robotsAiBotStatus.waf_blocked
          ? 'Edge WAF challenge (403/429) blocking simulated AI bots'
          : 'One or more AI crawlers disallowed in robots.txt',
    },
  ];

  return {
    domainUrl: summary.domainUrl,
    hostname: summary.hostname,
    brandName: summary.brandName,
    checkedAt: new Date().toISOString(),
    isShopify: summary.isShopify,
    detectedPlatform: resolvedPlatform,
    detectedPlatformLabel: resolvedPlatformLabel,
    shopifyMcpStatus: summary.shopifyMcpStatus,
    agentsMdStatus: summary.agentsMdStatus,
    llmsTxtStatus: summary.llmsTxtStatus,
    robotsAiBotStatus: summary.robotsAiBotStatus,
    jsonLdCount: summary.jsonLdCount,
    hasFaqSchema: jsonLdLive,
    crawlerReadability: summary.crawlerReadability,
    appliedFixTypes,
    checks,
  };
}

export interface EngineCitationShareItem {
  aiEngine: 'chatgpt' | 'gemini' | 'perplexity';
  engineLabel: string;
  shortLabel: string;
  totalSnapshots: number;
  mentionedCount: number;
  mentionRatePct: number;
  citedUrlCount: number;
  citationRatePct: number;
  bestRank: number | null;
  hallucinationCount: number;
  topRivals: string[];
  hasLiveTelemetry: boolean;
}

const TRACKED_ENGINES: Array<{
  aiEngine: 'chatgpt' | 'gemini' | 'perplexity';
  engineLabel: string;
  shortLabel: string;
}> = [
  {
    aiEngine: 'chatgpt',
    engineLabel: 'ChatGPT Search',
    shortLabel: 'ChatGPT',
  },
  {
    aiEngine: 'gemini',
    engineLabel: 'Google Gemini',
    shortLabel: 'Gemini',
  },
  {
    aiEngine: 'perplexity',
    engineLabel: 'Perplexity Agent',
    shortLabel: 'Perplexity',
  },
];

type SnapshotOrScanItem =
  | CitationSnapshotRow
  | EngineScanResult;

function normalizeSnapshotLike(item: SnapshotOrScanItem): {
  aiEngine: AiEngine;
  brandMentioned: boolean;
  citationRank: number | null;
  competitorsMentioned: string[];
  citedSourceUrls: string[];
  fanoutTelemetryType: FanoutTelemetryType;
  hallucinationDetected: boolean;
  hallucinationDetails: HallucinationDetail[];
  rawAnswerExcerpt: string;
} {
  if ('ai_engine' in item) {
    return {
      aiEngine: item.ai_engine,
      brandMentioned: item.brand_mentioned,
      citationRank: item.citation_rank,
      competitorsMentioned: item.competitors_mentioned ?? [],
      citedSourceUrls: item.cited_source_urls ?? [],
      fanoutTelemetryType: item.fanout_telemetry_type,
      hallucinationDetected: item.hallucination_detected,
      hallucinationDetails: item.hallucination_details ?? [],
      rawAnswerExcerpt: item.raw_answer_excerpt ?? '',
    };
  }
  return {
    aiEngine: item.aiEngine,
    brandMentioned: item.brandMentioned,
    citationRank: item.citationRank,
    competitorsMentioned: item.competitorsMentioned ?? [],
    citedSourceUrls: item.citedSourceUrls ?? [],
    fanoutTelemetryType: item.fanoutTelemetryType,
    hallucinationDetected: item.hallucinationDetected,
    hallucinationDetails: item.hallucinationDetails ?? [],
    rawAnswerExcerpt: item.rawAnswerExcerpt ?? '',
  };
}

export function summarizeEngineCitationShare(
  snapshots: SnapshotOrScanItem[],
  targetHostname?: string
): EngineCitationShareItem[] {
  const cleanTarget = targetHostname
    ? targetHostname
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0] ?? ''
    : '';

  const normalized = snapshots.map(normalizeSnapshotLike);
  return TRACKED_ENGINES.map(({ aiEngine, engineLabel, shortLabel }) => {
    const engineSnaps = normalized.filter((s) => s.aiEngine === aiEngine);
    const totalSnapshots = engineSnaps.length;
    const mentionedSnaps = engineSnaps.filter((s) => s.brandMentioned);
    const mentionedCount = mentionedSnaps.length;
    const mentionRatePct =
      totalSnapshots > 0
        ? Math.round((mentionedCount / totalSnapshots) * 100)
        : 0;

    const citedUrlCount = engineSnaps.filter((s) => {
      if (cleanTarget) {
        return s.citedSourceUrls.some((rawUrl) => {
          try {
            const host = new URL(rawUrl.trim()).hostname
              .replace(/^www\./, '')
              .toLowerCase();
            return host === cleanTarget || host.endsWith(`.${cleanTarget}`);
          } catch {
            return false;
          }
        });
      }
      return s.brandMentioned && s.citedSourceUrls.length > 0;
    }).length;

    const citationRatePct =
      totalSnapshots > 0
        ? Math.round((citedUrlCount / totalSnapshots) * 100)
        : 0;

    let bestRank: number | null = null;
    for (const snap of mentionedSnaps) {
      if (typeof snap.citationRank === 'number' && snap.citationRank > 0) {
        bestRank =
          bestRank === null
            ? snap.citationRank
            : Math.min(bestRank, snap.citationRank);
      }
    }

    const hallucinationCount = engineSnaps.filter(
      (s) => s.hallucinationDetected && s.hallucinationDetails.length > 0
    ).length;

    const topRivals: string[] = [];
    const seenLower = new Set<string>();
    for (const snap of engineSnaps) {
      for (const rawRival of snap.competitorsMentioned) {
        const clean = rawRival.trim();
        if (
          !clean ||
          /^(?:reddit\.com\s+buyer\s+threads|editorial\s+comparison\s+guides|category\s+directories)/i.test(
            clean
          ) ||
          /^Top\s+.+\s+Category\s+Peer\s+#\d+$/i.test(clean)
        ) {
          continue;
        }
        const key = clean.toLowerCase();
        if (!seenLower.has(key)) {
          seenLower.add(key);
          topRivals.push(clean);
          if (topRivals.length >= 2) break;
        }
      }
      if (topRivals.length >= 2) break;
    }

    const hasLiveTelemetry = engineSnaps.some(
      (s) => s.fanoutTelemetryType !== 'mock_fixture'
    );

    return {
      aiEngine,
      engineLabel,
      shortLabel,
      totalSnapshots,
      mentionedCount,
      mentionRatePct,
      citedUrlCount,
      citationRatePct,
      bestRank,
      hallucinationCount,
      topRivals,
      hasLiveTelemetry,
    };
  });
}

export type PitchShowcaseBucket = 'saas_d2c' | 'agencies' | 'local_services';

const AGENCY_SHOWCASE_HOSTS = new Set([
  'siegemedia.com',
  'omniscientdigital.com',
  'animalz.co',
  'barrelny.com',
  'singlegrain.com',
  'velstar.co.uk',
]);

const LOCAL_SERVICE_SHOWCASE_HOSTS = new Set([
  'hellotend.com',
  'ovme.com',
  'everbody.com',
  'lanierlawfirm.com',
  'bakerroofing.com',
  'horizonservices.com',
]);

export function classifyPitchShowcaseBucket(
  report: Pick<
    AgencyPitchReportRow,
    'prospect_domain' | 'prospect_brand_name' | 'summary_payload'
  >
): PitchShowcaseBucket {
  const host = report.prospect_domain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0] ?? '';

  if (AGENCY_SHOWCASE_HOSTS.has(host)) {
    return 'agencies';
  }
  if (LOCAL_SERVICE_SHOWCASE_HOSTS.has(host)) {
    return 'local_services';
  }

  const corpus = [
    host,
    report.prospect_brand_name,
    ...(report.summary_payload?.top_gaps ?? []),
    ...(report.summary_payload?.recommended_fixes ?? []),
  ].join(' ');

  if (
    /\b(?:dental|dentist|orthodont|medspa|med\s*spa|botox|injectable|law\s*firm|attorney|lawyer|legal\s+service|roofing|roofer|hvac|plumbing|heating|cooling|Dentist|MedicalBusiness|LegalService|RoofingContractor|HVACBusiness)\b/i.test(
      corpus
    )
  ) {
    return 'local_services';
  }

  if (
    /\b(?:seo\s+agency|content\s+agency|digital\s+pr|marketing\s+agency|growth\s+agency|shopify\s+plus\s+agency|creative\s+agency|ProfessionalService)\b/i.test(
      corpus
    )
  ) {
    return 'agencies';
  }

  return 'saas_d2c';
}

export type CitationSourceOwnership = 'citation_gap' | 'co_cited' | 'owned';

export type CitationSourceCategory =
  | 'ugc_community'
  | 'review_directory'
  | 'editorial_media'
  | 'competitor_site'
  | 'owned_domain';

export interface RankedCitationSourceItem {
  sourceHost: string;
  ownership: CitationSourceOwnership;
  sourceCategory: CitationSourceCategory;
  sourceCategoryLabel: string;
  recommendedAction: string;
  enginesCiting: AiEngine[];
  citationCount: number;
  rivalsFed: string[];
  urls: string[];
}

const UGC_COMMUNITY_HOSTS = new Set([
  'reddit.com',
  'quora.com',
  'news.ycombinator.com',
  'github.com',
  'stackoverflow.com',
  'youtube.com',
  'youtu.be',
  'medium.com',
  'substack.com',
  'dev.to',
  'discord.com',
]);

const REVIEW_DIRECTORY_HOSTS = new Set([
  'g2.com',
  'capterra.com',
  'trustpilot.com',
  'clutch.co',
  'gartner.com',
  'trustradius.com',
  'getapp.com',
  'softwareadvice.com',
  'producthunt.com',
  'yelp.com',
  'avvo.com',
  'zocdoc.com',
  'angi.com',
  'bbb.org',
  'martindale.com',
  'superlawyers.com',
  'goodfirms.co',
  'designrush.com',
  'apps.shopify.com',
  'shopify.com',
]);

export function classifyCitationSourceCategory(params: {
  sourceHost: string;
  isOwned: boolean;
  knownRivals: string[];
}): {
  sourceCategory: CitationSourceCategory;
  sourceCategoryLabel: string;
  recommendedAction: string;
} {
  if (params.isOwned) {
    return {
      sourceCategory: 'owned_domain',
      sourceCategoryLabel: 'Owned Domain',
      recommendedAction: 'Keep JSON-LD & /agents.md synced',
    };
  }

  const host = params.sourceHost.toLowerCase().replace(/^www\./, '');
  const matchesSet = (set: Set<string>): boolean => {
    for (const entry of set) {
      if (host === entry || host.endsWith(`.${entry}`)) return true;
    }
    return false;
  };

  if (matchesSet(UGC_COMMUNITY_HOSTS)) {
    return {
      sourceCategory: 'ugc_community',
      sourceCategoryLabel: 'UGC / Community',
      recommendedAction: 'Join thread with factual founder reply',
    };
  }

  if (matchesSet(REVIEW_DIRECTORY_HOSTS)) {
    return {
      sourceCategory: 'review_directory',
      sourceCategoryLabel: 'Review Directory',
      recommendedAction: 'Claim & verify directory profile',
    };
  }

  const hostSlug = (host.split('.')[0] ?? '').replace(/[^a-z0-9]/g, '');
  if (hostSlug.length >= 4) {
    const matchesRival = params.knownRivals.some((r) => {
      const rivalSlug = r
        .toLowerCase()
        .replace(/\.[a-z]{2,}(?:\.[a-z]{2})?$/, '')
        .replace(/[^a-z0-9]/g, '');
      return (
        rivalSlug.length >= 4 &&
        (hostSlug === rivalSlug ||
          hostSlug.includes(rivalSlug) ||
          rivalSlug.includes(hostSlug))
      );
    });
    if (matchesRival) {
      return {
        sourceCategory: 'competitor_site',
        sourceCategoryLabel: 'Competitor Site',
        recommendedAction: 'Publish direct comparison FAQ on your site',
      };
    }
  }

  return {
    sourceCategory: 'editorial_media',
    sourceCategoryLabel: 'Editorial / Media',
    recommendedAction: 'Send factual spec & /agents.md update',
  };
}

const OWNERSHIP_PRIORITY: Record<CitationSourceOwnership, number> = {
  citation_gap: 0,
  co_cited: 1,
  owned: 2,
};

export function rankCitationGapSources(params: {
  targetHostname: string;
  snapshots: SnapshotOrScanItem[];
}): RankedCitationSourceItem[] {
  const cleanTarget = params.targetHostname
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0] ?? '';

  const byHost = new Map<
    string,
    {
      engines: Set<AiEngine>;
      citationCount: number;
      sawBrandMention: boolean;
      sawBrandOmission: boolean;
      rivals: string[];
      seenRivals: Set<string>;
      urls: string[];
      seenUrls: Set<string>;
    }
  >();

  for (const rawSnap of params.snapshots) {
    const snap = normalizeSnapshotLike(rawSnap);
    const hostsInThisSnap = new Set<string>();

    for (const rawUrl of snap.citedSourceUrls) {
      const trimmed = rawUrl.trim();
      if (!trimmed) continue;
      let parsedHost = '';
      try {
        const u = new URL(trimmed);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') continue;
        parsedHost = u.hostname.replace(/^www\./, '').toLowerCase();
      } catch {
        continue;
      }
      if (!parsedHost) continue;

      let bucket = byHost.get(parsedHost);
      if (!bucket) {
        bucket = {
          engines: new Set<AiEngine>(),
          citationCount: 0,
          sawBrandMention: false,
          sawBrandOmission: false,
          rivals: [],
          seenRivals: new Set<string>(),
          urls: [],
          seenUrls: new Set<string>(),
        };
        byHost.set(parsedHost, bucket);
      }

      bucket.engines.add(snap.aiEngine);
      if (!hostsInThisSnap.has(parsedHost)) {
        hostsInThisSnap.add(parsedHost);
        bucket.citationCount += 1;
      }
      if (snap.brandMentioned) {
        bucket.sawBrandMention = true;
      } else {
        bucket.sawBrandOmission = true;
      }

      if (!bucket.seenUrls.has(trimmed) && bucket.urls.length < 4) {
        bucket.seenUrls.add(trimmed);
        bucket.urls.push(trimmed);
      }

      for (const rawRival of snap.competitorsMentioned) {
        const clean = rawRival.trim();
        if (
          !clean ||
          /^(?:reddit\.com\s+buyer\s+threads|editorial\s+comparison\s+guides|category\s+directories)/i.test(
            clean
          ) ||
          /^Top\s+.+\s+Category\s+Peer\s+#\d+$/i.test(clean)
        ) {
          continue;
        }
        const key = clean.toLowerCase();
        if (!bucket.seenRivals.has(key) && bucket.rivals.length < 3) {
          bucket.seenRivals.add(key);
          bucket.rivals.push(clean);
        }
      }
    }
  }

  const allKnownRivals = Array.from(
    new Set(
      params.snapshots.flatMap((s) => normalizeSnapshotLike(s).competitorsMentioned)
    )
  );

  const ENGINE_ORDER: AiEngine[] = ['chatgpt', 'gemini', 'perplexity', 'claude'];
  const items: RankedCitationSourceItem[] = [];

  for (const [sourceHost, bucket] of byHost.entries()) {
    const isOwned =
      Boolean(cleanTarget) &&
      (sourceHost === cleanTarget || sourceHost.endsWith(`.${cleanTarget}`));
    const ownership: CitationSourceOwnership = isOwned
      ? 'owned'
      : bucket.sawBrandMention
        ? 'co_cited'
        : 'citation_gap';

    const categoryInfo = classifyCitationSourceCategory({
      sourceHost,
      isOwned,
      knownRivals: allKnownRivals,
    });

    const enginesCiting = ENGINE_ORDER.filter((e) => bucket.engines.has(e));
    items.push({
      sourceHost,
      ownership,
      sourceCategory: categoryInfo.sourceCategory,
      sourceCategoryLabel: categoryInfo.sourceCategoryLabel,
      recommendedAction: categoryInfo.recommendedAction,
      enginesCiting,
      citationCount: bucket.citationCount,
      rivalsFed: isOwned ? [] : bucket.rivals,
      urls: bucket.urls,
    });
  }

  items.sort((a, b) => {
    const prioDiff =
      OWNERSHIP_PRIORITY[a.ownership] - OWNERSHIP_PRIORITY[b.ownership];
    if (prioDiff !== 0) return prioDiff;
    if (b.enginesCiting.length !== a.enginesCiting.length) {
      return b.enginesCiting.length - a.enginesCiting.length;
    }
    if (b.citationCount !== a.citationCount) {
      return b.citationCount - a.citationCount;
    }
    return a.sourceHost.localeCompare(b.sourceHost);
  });

  return items;
}

function formatEngineDisplayName(engine: AiEngine): string {
  switch (engine) {
    case 'chatgpt':
      return 'ChatGPT';
    case 'gemini':
      return 'Google Gemini';
    case 'perplexity':
      return 'Perplexity';
    case 'claude':
      return 'Claude';
  }
}

export function buildTargetedCitationOutreachDraft(params: {
  brandName: string;
  hostname: string;
  coreOffering: string;
  pricingSummary: string;
  shippingOrServiceArea?: string;
  sourceHost: string;
  sourceCategory?: CitationSourceCategory;
  targetUrl: string;
  enginesCiting: AiEngine[];
  rivalsFed: string[];
}): EnforcedQualityArtifact {
  const cleanHost = params.hostname
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0] ?? params.hostname;

  const resolvedCategory: CitationSourceCategory =
    params.sourceCategory ??
    classifyCitationSourceCategory({
      sourceHost: params.sourceHost,
      isOwned: false,
      knownRivals: params.rivalsFed,
    }).sourceCategory;

  const engineLabels =
    params.enginesCiting.length > 0
      ? params.enginesCiting.map(formatEngineDisplayName).join(' and ')
      : 'ChatGPT and Perplexity';

  const rivalsClause =
    params.rivalsFed.length > 0
      ? params.rivalsFed.slice(0, 2).join(' and ')
      : 'alternatives in this category';

  const offeringClean = params.coreOffering
    .trim()
    .replace(/\.+$/, '')
    .slice(0, 130);
  const pricingClean = params.pricingSummary
    .trim()
    .replace(/\.+$/, '')
    .slice(0, 120);
  const coverageClean = (params.shippingOrServiceArea ?? '')
    .trim()
    .replace(/\.+$/, '')
    .slice(0, 110);

  if (resolvedCategory === 'ugc_community') {
    const ugcDraft = [
      `Channel: Disclosed First-Party Thread Reply (${params.sourceHost})`,
      `Target Thread: ${params.targetUrl}`,
      '',
      `Disclosure: I work on ${params.brandName} (${cleanHost}). Sharing verified specs here because buyers comparing ${rivalsClause} — and AI engines like ${engineLabels} citing ${params.targetUrl} — often ask for exact pricing and fulfillment rules:`,
      `- What we provide: ${offeringClean || `${params.brandName} verified products and services`}.`,
      `- Published pricing: ${pricingClean || `Published directly at https://${cleanHost}`}${coverageClean ? ` (${coverageClean})` : ''}.`,
      `- Full machine-readable spec sheet (zero sales gate): https://${cleanHost}/agents.md`,
      '',
      `Happy to answer specific technical or edge-case questions in-thread.`,
    ].join('\n');
    return enforceQualityGate95(ugcDraft, 'citation_outreach_brief');
  }

  if (resolvedCategory === 'review_directory') {
    const directoryDraft = [
      `Playbook: ${params.sourceHost} Profile Sync & Verified Customer Review Request`,
      `Cited Directory URL: ${params.targetUrl}`,
      '',
      `1. Update Your ${params.sourceHost} Listing Copy (Match /agents.md):`,
      `"${params.brandName} (${cleanHost}): ${offeringClean || 'Verified category provider'}. Pricing: ${pricingClean || `See https://${cleanHost}`}.${coverageClean ? ` Coverage: ${coverageClean}.` : ''} Canonical specs: https://${cleanHost}/agents.md"`,
      '',
      `2. Candid Customer Review Note (Send to 5 Active Customers — Zero Incentives):`,
      `"Quick favor: ${engineLabels} pull heavily from ${params.sourceHost} (${params.targetUrl}) when buyers compare ${rivalsClause}. If our team has earned it, a candid 3-sentence review on ${params.sourceHost} noting your use case and plan tier helps prospective buyers verify real outcomes."`,
    ].join('\n');
    return enforceQualityGate95(directoryDraft, 'citation_outreach_brief');
  }

  if (resolvedCategory === 'competitor_site') {
    const rivalBrandGuess =
      params.rivalsFed[0] ||
      params.sourceHost.replace(/^www\./, '').split('.')[0] ||
      params.sourceHost;
    const slugA = cleanHost.split('.')[0] ?? 'brand';
    const slugB =
      params.sourceHost
        .replace(/^www\./, '')
        .split('.')[0]
        ?.replace(/[^a-z0-9]+/gi, '-')
        .toLowerCase() ?? 'rival';
    const counterDraft = [
      `Counter-Playbook: Displace Direct Competitor Citation (${params.sourceHost})`,
      `Competitor URL Cited by ${engineLabels}: ${params.targetUrl}`,
      '',
      `Do not email ${params.sourceHost}. ${engineLabels} cite ${params.targetUrl} directly when buyers evaluate ${rivalsClause} because ${params.sourceHost} publishes structured self-comparison tables.`,
      `1. Publish a Server-Rendered Comparison Route (/compare/${slugA}-vs-${slugB}) in Step 02 locking ${params.brandName} to verified facts (${pricingClean || 'published pricing'}) alongside objective buyer checkpoints for ${rivalBrandGuess}.`,
      `2. Cross-link that comparison route inside https://${cleanHost}/agents.md and https://${cleanHost}/llms.txt so GPTBot and PerplexityBot index your first-party counter-page.`,
    ].join('\n');
    return enforceQualityGate95(counterDraft, 'citation_outreach_brief');
  }

  const editorialDraft = [
    `Subject: Factual spec update for ${params.sourceHost} (${params.brandName})`,
    '',
    `Read your piece at ${params.targetUrl} — ${engineLabels} currently cite that URL when buyers compare ${rivalsClause}.`,
    `We operate ${params.brandName} (${cleanHost})${
      offeringClean ? ` — ${offeringClean}` : ''
    }${pricingClean ? ` (${pricingClean})` : ''}.`,
    `Our current pricing, policies, and JSON-LD product specs live in plain Markdown at https://${cleanHost}/agents.md so your editorial team can verify facts in 15 seconds.`,
    `Happy to share a test login or sample order if you update the comparison.`,
  ].join('\n');

  return enforceQualityGate95(editorialDraft, 'citation_outreach_brief');
}

export function buildCitationGapActionPlaybookMarkdown(params: {
  brandName: string;
  hostname: string;
  coreOffering: string;
  pricingSummary: string;
  shippingOrServiceArea?: string;
  rankedSources: RankedCitationSourceItem[];
}): EnforcedQualityArtifact {
  const cleanHost = params.hostname
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0] ?? params.hostname;

  const actionable = params.rankedSources.filter(
    (s) => s.ownership !== 'owned' && s.urls.length > 0
  );

  const lines: string[] = [
    `# Off-Site AI Citation Acquisition Playbook — ${params.brandName} (${cleanHost})`,
    '',
    `> **Canonical Truth Anchor:** \`https://${cleanHost}/agents.md\` · **Actionable Third-Party Sources:** \`${actionable.length}\``,
    '',
    `AI answer engines (ChatGPT Search, Perplexity, Google Gemini) weight third-party Reddit/HN discussions, review directories (G2, Clutch, Trustpilot), editorial comparison guides, and structured rival comparison pages alongside your own domain. Execute the channel-specific actions below in priority order.`,
  ];

  if (actionable.length === 0) {
    lines.push(
      '',
      `## Status`,
      `No external third-party citation gaps are currently recorded for \`${cleanHost}\`. Add commercial comparison prompts in Step 03 to uncover external articles and community threads feeding AI answers.`
    );
    return enforceQualityGate95(lines.join('\n'), 'agents_md');
  }

  actionable.slice(0, 12).forEach((src, index) => {
    const primaryUrl = src.urls[0]!;
    const draft = buildTargetedCitationOutreachDraft({
      brandName: params.brandName,
      hostname: cleanHost,
      coreOffering: params.coreOffering,
      pricingSummary: params.pricingSummary,
      shippingOrServiceArea: params.shippingOrServiceArea,
      sourceHost: src.sourceHost,
      sourceCategory: src.sourceCategory,
      targetUrl: primaryUrl,
      enginesCiting: src.enginesCiting,
      rivalsFed: src.rivalsFed,
    });

    lines.push(
      '',
      `## ${index + 1}. ${src.sourceHost} — ${src.sourceCategoryLabel} (${src.ownership === 'citation_gap' ? 'CITATION GAP' : 'CO-CITED'})`,
      `- **Engines Citing:** ${src.enginesCiting.map((e) => e.toUpperCase()).join(', ')}`,
      `- **Primary Cited URL:** \`${primaryUrl}\``,
      `- **Channel Strategy:** ${src.recommendedAction}`,
      '',
      '```text',
      draft.content,
      '```'
    );
  });

  return enforceQualityGate95(lines.join('\n'), 'agents_md');
}

export interface ScoreDeltaSummary {
  previousVisibilityScore: number;
  currentVisibilityScore: number;
  visibilityDelta: number;
  previousAccuracyScore: number;
  currentAccuracyScore: number;
  accuracyDelta: number;
  baselineLabel: 'initial_audit' | 'previous_scan';
  verifiedLiveChecksCount?: number;
}

export function computeScoreDeltaSummary(params: {
  previousVisibilityScore: number;
  currentVisibilityScore: number;
  previousAccuracyScore: number;
  currentAccuracyScore: number;
  baselineLabel?: 'initial_audit' | 'previous_scan';
  verifiedLiveChecksCount?: number;
}): ScoreDeltaSummary {
  const prevVis = Math.max(
    0,
    Math.min(100, Math.round(params.previousVisibilityScore))
  );
  const currVis = Math.max(
    0,
    Math.min(100, Math.round(params.currentVisibilityScore))
  );
  const prevAcc = Math.max(
    0,
    Math.min(100, Math.round(params.previousAccuracyScore))
  );
  const currAcc = Math.max(
    0,
    Math.min(100, Math.round(params.currentAccuracyScore))
  );

  return {
    previousVisibilityScore: prevVis,
    currentVisibilityScore: currVis,
    visibilityDelta: currVis - prevVis,
    previousAccuracyScore: prevAcc,
    currentAccuracyScore: currAcc,
    accuracyDelta: currAcc - prevAcc,
    baselineLabel: params.baselineLabel ?? 'previous_scan',
    ...(params.verifiedLiveChecksCount !== undefined
      ? { verifiedLiveChecksCount: params.verifiedLiveChecksCount }
      : {}),
  };
}

const PATIENT_ZERO_REMEDIATION_BASELINES: Record<
  string,
  { visibility: number; accuracy: number }
> = {
  'aurearoasters.com': { visibility: 41, accuracy: 68 },
  'mosaicroasters.com': { visibility: 52, accuracy: 54 },
};

export function resolveInitialDomainScoreDeltas(
  domains: Array<
    Pick<
      DomainRow,
      'id' | 'domain_url' | 'visibility_score' | 'accuracy_score'
    >
  >
): Record<string, ScoreDeltaSummary> {
  const map: Record<string, ScoreDeltaSummary> = {};
  for (const domain of domains) {
    let host = '';
    try {
      host = new URL(domain.domain_url).hostname
        .replace(/^www\./, '')
        .toLowerCase();
    } catch {
      host = domain.domain_url
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0] ?? '';
    }

    const baseline = PATIENT_ZERO_REMEDIATION_BASELINES[host];
    if (!baseline) continue;

    if (
      domain.visibility_score > baseline.visibility ||
      domain.accuracy_score > baseline.accuracy
    ) {
      map[domain.id] = computeScoreDeltaSummary({
        previousVisibilityScore: Math.min(
          baseline.visibility,
          domain.visibility_score
        ),
        currentVisibilityScore: domain.visibility_score,
        previousAccuracyScore: Math.min(
          baseline.accuracy,
          domain.accuracy_score
        ),
        currentAccuracyScore: domain.accuracy_score,
        baselineLabel: 'initial_audit',
      });
    }
  }
  return map;
}

export type BrandSentimentFraming =
  | 'recommended'
  | 'neutral'
  | 'cautionary'
  | 'invisible';

export interface RivalShareOfVoiceItem {
  entityName: string;
  isTargetBrand: boolean;
  mentions: number;
  shareOfVoicePct: number;
}

export interface BrandSentimentSummary {
  dominantFraming: BrandSentimentFraming;
  sentimentScore: number;
  recommendedCount: number;
  neutralCount: number;
  cautionaryCount: number;
  omittedCount: number;
  recommendedPct: number;
  neutralPct: number;
  cautionaryPct: number;
  averageRank: number | null;
  headToHeadSov: RivalShareOfVoiceItem[];
}

const POSITIVE_FRAMING_MARKER =
  /\b(?:top\s+pick|recommended|standout|best\s+for|trusted|leading|strong\s+choice|verified|popular\s+choice|ranked\s+#1)\b/i;

const CAUTIONARY_FRAMING_MARKER =
  /\b(?:expensive|overpriced|limited|lacks|complaint|complaints|drawback|drawbacks|outdated|not\s+ideal|missing|downside|slow\s+support)\b/i;

export function summarizeBrandSentimentAndSov(params: {
  brandName: string;
  snapshots: SnapshotOrScanItem[];
}): BrandSentimentSummary {
  const normalized = params.snapshots.map(normalizeSnapshotLike);
  const total = normalized.length;

  let recommendedCount = 0;
  let neutralCount = 0;
  let cautionaryCount = 0;
  let omittedCount = 0;
  let rankSum = 0;
  let rankCount = 0;

  for (const snap of normalized) {
    if (!snap.brandMentioned) {
      omittedCount += 1;
      continue;
    }

    if (typeof snap.citationRank === 'number' && snap.citationRank > 0) {
      rankSum += snap.citationRank;
      rankCount += 1;
    }

    const excerpt = snap.rawAnswerExcerpt;
    const hasHallucination =
      snap.hallucinationDetected && snap.hallucinationDetails.length > 0;

    if (hasHallucination || CAUTIONARY_FRAMING_MARKER.test(excerpt)) {
      cautionaryCount += 1;
    } else if (
      (typeof snap.citationRank === 'number' && snap.citationRank <= 2) ||
      POSITIVE_FRAMING_MARKER.test(excerpt)
    ) {
      recommendedCount += 1;
    } else {
      neutralCount += 1;
    }
  }

  const mentionedTotal = recommendedCount + neutralCount + cautionaryCount;
  const recommendedPct =
    mentionedTotal > 0
      ? Math.round((recommendedCount / mentionedTotal) * 100)
      : 0;
  const cautionaryPct =
    mentionedTotal > 0
      ? Math.round((cautionaryCount / mentionedTotal) * 100)
      : 0;
  const neutralPct =
    mentionedTotal > 0
      ? Math.max(0, 100 - recommendedPct - cautionaryPct)
      : 0;

  let dominantFraming: BrandSentimentFraming = 'invisible';
  if (mentionedTotal > 0) {
    if (cautionaryCount > recommendedCount && cautionaryCount >= neutralCount) {
      dominantFraming = 'cautionary';
    } else if (recommendedCount >= neutralCount) {
      dominantFraming = 'recommended';
    } else {
      dominantFraming = 'neutral';
    }
  }

  const sentimentScore =
    mentionedTotal === 0
      ? 0
      : Math.max(
          10,
          Math.min(
            100,
            Math.round(
              (recommendedCount * 100 +
                neutralCount * 72 +
                cautionaryCount * 28) /
                mentionedTotal
            )
          )
        );

  const averageRank =
    rankCount > 0 ? Math.round((rankSum / rankCount) * 10) / 10 : null;

  // Head-to-head Share of Voice against top 3 named rivals across all snapshots
  const rivalCounts = new Map<string, { display: string; count: number }>();
  const targetClean = params.brandName.trim();
  const targetKey = targetClean.toLowerCase().replace(/[^a-z0-9]/g, '');

  for (const snap of normalized) {
    const seenInSnap = new Set<string>();
    for (const rawRival of snap.competitorsMentioned) {
      const clean = rawRival.trim();
      if (
        !clean ||
        /^(?:reddit\.com\s+buyer\s+threads|editorial\s+comparison\s+guides|category\s+directories)/i.test(
          clean
        ) ||
        /^Top\s+.+\s+Category\s+Peer\s+#\d+$/i.test(clean)
      ) {
        continue;
      }
      const key = clean
        .toLowerCase()
        .replace(/^www\./, '')
        .replace(/\.[a-z]{2,}(?:\.[a-z]{2})?$/, '')
        .replace(/[^a-z0-9]/g, '');
      if (!key || key === targetKey || seenInSnap.has(key)) continue;
      seenInSnap.add(key);

      const prev = rivalCounts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        rivalCounts.set(key, { display: clean, count: 1 });
      }
    }
  }

  const topThreeRivals = Array.from(rivalCounts.values())
    .sort((a, b) => b.count - a.count || a.display.localeCompare(b.display))
    .slice(0, 3);

  const denom = Math.max(1, total);
  const headToHeadSov: RivalShareOfVoiceItem[] = [
    {
      entityName: targetClean || 'Your Brand',
      isTargetBrand: true,
      mentions: mentionedTotal,
      shareOfVoicePct: total > 0 ? Math.round((mentionedTotal / denom) * 100) : 0,
    },
    ...topThreeRivals.map((r) => ({
      entityName: r.display,
      isTargetBrand: false,
      mentions: r.count,
      shareOfVoicePct: total > 0 ? Math.round((r.count / denom) * 100) : 0,
    })),
  ].sort((a, b) => {
    if (b.shareOfVoicePct !== a.shareOfVoicePct) {
      return b.shareOfVoicePct - a.shareOfVoicePct;
    }
    if (a.isTargetBrand !== b.isTargetBrand) {
      return a.isTargetBrand ? -1 : 1;
    }
    return a.entityName.localeCompare(b.entityName);
  });

  return {
    dominantFraming,
    sentimentScore,
    recommendedCount,
    neutralCount,
    cautionaryCount,
    omittedCount,
    recommendedPct,
    neutralPct,
    cautionaryPct,
    averageRank,
    headToHeadSov,
  };
}

export interface CommerceAttributeItem {
  id:
    | 'price_specification'
    | 'fulfillment_or_area'
    | 'availability_and_exclusions'
    | 'entity_identifiers'
    | 'agent_protocol_feed';
  label: string;
  liveOnSite: boolean;
  readyInBundle: boolean;
  detail: string;
}

export interface CommerceReadinessSummary {
  readinessPct: number;
  passedCount: number;
  totalCount: number;
  attributes: CommerceAttributeItem[];
}

export function evaluateCommerceAttributeReadiness(params: {
  domain: Pick<
    DomainRow,
    | 'brand_name'
    | 'domain_url'
    | 'is_shopify'
    | 'shopify_mcp_status'
    | 'agents_md_status'
    | 'llms_txt_status'
    | 'brand_truth_sheet'
  >;
  fixes: Array<Pick<GeneratedFixRow, 'fix_type' | 'content_payload' | 'is_applied'>>;
}): CommerceReadinessSummary {
  const { domain, fixes } = params;
  const truth = domain.brand_truth_sheet;

  const jsonLdFix = fixes.find((f) => f.fix_type === 'json_ld_schema');
  const agentsFix = fixes.find(
    (f) => f.fix_type === 'agents_md' || f.fix_type === 'shopify_agents_liquid'
  );
  const llmsFix = fixes.find((f) => f.fix_type === 'llms_txt');

  const hasExplicitPricing =
    /\$\d|\bUSD\b|\bEUR\b|\bGBP\b|\bfree\b|\bper\s+month\b|\/mo\b/i.test(
      truth.verified_pricing_summary
    );
  const hasExplicitArea = truth.shipping_or_service_area.trim().length >= 8;
  const hasExplicitExclusions =
    truth.discontinued_or_false_claims_to_flag.length > 0;

  const jsonLdLive = Boolean(jsonLdFix?.is_applied);
  const agentsLive =
    domain.agents_md_status === 'custom_enriched' || Boolean(agentsFix?.is_applied);
  const llmsLive =
    domain.llms_txt_status === 'present' || Boolean(llmsFix?.is_applied);
  const ucpLive =
    domain.is_shopify &&
    (domain.shopify_mcp_status === 'ucp_active' ||
      domain.shopify_mcp_status === 'legacy_mcp_active');

  const attributes: CommerceAttributeItem[] = [
    {
      id: 'price_specification',
      label: domain.is_shopify
        ? 'SKU OfferCatalog & Currency Pricing'
        : 'Plan Tiers & Currency Offer Schema',
      liveOnSite: hasExplicitPricing && (jsonLdLive || agentsLive),
      readyInBundle: Boolean(jsonLdFix || agentsFix),
      detail: hasExplicitPricing
        ? `Verified pricing (${truth.verified_pricing_summary.slice(0, 68)})${jsonLdLive || agentsLive ? ' published live' : ' ready in JSON-LD + /agents.md bundle'}`
        : 'Add explicit tier or SKU pricing in Step 1 Brand Truth Sheet so ChatGPT Shopping does not guess.',
    },
    {
      id: 'fulfillment_or_area',
      label: domain.is_shopify
        ? 'Shipping Thresholds & Delivery Radius'
        : 'Service Coverage, Onboarding & SLA Terms',
      liveOnSite: hasExplicitArea && (jsonLdLive || agentsLive),
      readyInBundle: Boolean(jsonLdFix || agentsFix),
      detail: hasExplicitArea
        ? `${truth.shipping_or_service_area.slice(0, 74)}${jsonLdLive || agentsLive ? ' live on site' : ' encoded in fix bundle'}`
        : 'Specify shipping minimums, regions, or service coverage in Step 1.',
    },
    {
      id: 'availability_and_exclusions',
      label: 'Negative SKU / Feature Guardrails',
      liveOnSite: hasExplicitExclusions && agentsLive,
      readyInBundle: Boolean(agentsFix),
      detail: hasExplicitExclusions
        ? `${truth.discontinued_or_false_claims_to_flag.length} false-claim guardrail(s) ${agentsLive ? 'enforced at /agents.md' : 'staged in /agents.md fix'}`
        : 'Add discontinued SKUs or unsupported features in Step 1 to prevent AI hallucinations.',
    },
    {
      id: 'entity_identifiers',
      label: 'Canonical Entity & FAQPage JSON-LD Graph',
      liveOnSite: jsonLdLive,
      readyInBundle: Boolean(jsonLdFix),
      detail: jsonLdLive
        ? 'Live schema.org entity + FAQPage graph verified on homepage'
        : 'Paste the generated JSON-LD graph before </head> and click Verify Live Fixes.',
    },
    {
      id: 'agent_protocol_feed',
      label: domain.is_shopify
        ? 'Shopify UCP (/api/ucp/mcp) + /agents.md Feed'
        : 'Canonical /llms.txt + /agents.md Protocol Feeds',
      liveOnSite: domain.is_shopify ? ucpLive && agentsLive : llmsLive && agentsLive,
      readyInBundle: Boolean(llmsFix && agentsFix),
      detail: domain.is_shopify
        ? ucpLive && agentsLive
          ? 'Shopify /api/ucp/mcp catalog + custom AI truth feed active'
          : ucpLive
            ? '/api/ucp/mcp active — publish custom agents.md.liquid / AI facts override'
            : 'Enable Shopify storefront catalog endpoint and publish custom AI facts'
        : llmsLive && agentsLive
          ? 'Both /llms.txt and /agents.md return verified HTTP 200 Markdown'
          : 'Publish /llms.txt and /agents.md at your domain root for direct agent retrieval.',
    },
  ];

  const passedCount = attributes.filter((a) => a.liveOnSite).length;
  const readinessPct = Math.round((passedCount / attributes.length) * 100);

  return {
    readinessPct,
    passedCount,
    totalCount: attributes.length,
    attributes,
  };
}

export function buildExecutiveAuditReportMarkdown(params: {
  domain: Pick<
    DomainRow,
    | 'brand_name'
    | 'domain_url'
    | 'is_shopify'
    | 'shopify_mcp_status'
    | 'agents_md_status'
    | 'llms_txt_status'
    | 'robots_ai_bot_status'
    | 'brand_truth_sheet'
    | 'visibility_score'
    | 'accuracy_score'
  >;
  snapshots: SnapshotOrScanItem[];
  fixes: Array<
    Pick<
      GeneratedFixRow,
      'fix_type' | 'title' | 'content_payload' | 'is_applied' | 'natural_quality_score'
    >
  >;
  trackedPrompts?: string[];
  crawlerReadability?: CrawlerReadabilityReport | null;
  aiReferralVisits?: number;
  aiReferralRevenueUsd?: number;
  aiBotCrawls?: number;
  suggestedPrompts?: SuggestedBuyerPrompt[];
}): EnforcedQualityArtifact {
  const { domain, snapshots, fixes } = params;
  const cleanHost =
    domain.domain_url
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0] ?? domain.domain_url;

  const engineShare = summarizeEngineCitationShare(snapshots, cleanHost);
  const sentiment = summarizeBrandSentimentAndSov({
    brandName: domain.brand_name,
    snapshots,
  });
  const commerce = evaluateCommerceAttributeReadiness({ domain, fixes });
  const rankedSources = rankCitationGapSources({
    targetHostname: cleanHost,
    snapshots,
  });

  const suggested =
    params.suggestedPrompts ??
    generateSuggestedBuyerPrompts({
      hostname: cleanHost,
      brandName: domain.brand_name,
      coreOffering: domain.brand_truth_sheet.core_offering,
      pricingSummary: domain.brand_truth_sheet.verified_pricing_summary,
      shippingOrServiceArea: domain.brand_truth_sheet.shipping_or_service_area,
      isShopify: domain.is_shopify,
      topRivals: sentiment.headToHeadSov
        .filter((r) => !r.isTargetBrand)
        .map((r) => r.entityName),
      existingPrompts: params.trackedPrompts ?? [],
    });

  const normalizedSnaps = snapshots.map(normalizeSnapshotLike);
  const allHallucinations = normalizedSnaps.flatMap(
    (s) => s.hallucinationDetails
  );

  const botRows: Array<[string, boolean]> = [
    ['GPTBot', domain.robots_ai_bot_status.GPTBot],
    ['OAI-SearchBot', domain.robots_ai_bot_status['OAI-SearchBot']],
    ['PerplexityBot', domain.robots_ai_bot_status.PerplexityBot],
    ['ClaudeBot', domain.robots_ai_bot_status.ClaudeBot],
    ['Google-Extended', domain.robots_ai_bot_status['Google-Extended']],
  ];

  const lines: string[] = [
    `# Executive AI Search & Agent Readiness Report — ${domain.brand_name} (${cleanHost})`,
    '',
    `Generated by Verisource (\`https://verisource.dev\`). Short report covering AI search citations, claim accuracy, crawler readability, and structured protocol readiness.`,
    '',
    `## 1. Executive Scorecard`,
    `- **AI Visibility Score:** \`${domain.visibility_score} / 100\``,
    `- **Brand Truth Accuracy:** \`${domain.accuracy_score}%\` (\`${allHallucinations.length}\` claim conflict(s) flagged)`,
    `- **Dominant Sentiment Framing:** \`${sentiment.dominantFraming.toUpperCase()}\` (\`${sentiment.sentimentScore}/100\`, avg rank \`${sentiment.averageRank !== null ? `#${sentiment.averageRank}` : 'OMITTED'}\`)`,
    `- **AI Shopping & Offer Readiness:** \`${commerce.passedCount} / ${commerce.totalCount}\` (\`${commerce.readinessPct}%\`)`,
  ];

  if (
    params.aiReferralVisits !== undefined ||
    params.aiBotCrawls !== undefined
  ) {
    lines.push(
      `- **Observed Attribution Telemetry:** \`${params.aiReferralVisits ?? 0}\` AI referral visit(s), \`$${(params.aiReferralRevenueUsd ?? 0).toFixed(2)}\` verified checkout revenue, \`${params.aiBotCrawls ?? 0}\` edge AI bot crawl(s)`
    );
  }

  lines.push(
    '',
    `## 2. Engine-by-Engine Mention vs. Citation Rate`,
    '| Engine | Mentioned | Mention Rate | Cited URL Rate | Best Rank | Top Rivals Named |',
    '| --- | --- | --- | --- | --- | --- |'
  );

  for (const row of engineShare) {
    lines.push(
      `| ${row.engineLabel} | ${row.mentionedCount}/${row.totalSnapshots} | ${row.mentionRatePct}% | ${row.citationRatePct}% | ${row.bestRank !== null ? `#${row.bestRank}` : 'Omitted'} | ${row.topRivals.join(', ') || 'None'} |`
    );
  }

  lines.push(
    '',
    `## 3. Brand Sentiment & Head-to-Head Rival Share of Voice`,
    `- **Sentiment Split:** \`${sentiment.recommendedPct}%\` Recommended (\`${sentiment.recommendedCount}\`), \`${sentiment.neutralPct}%\` Neutral (\`${sentiment.neutralCount}\`), \`${sentiment.cautionaryPct}%\` Cautionary (\`${sentiment.cautionaryCount}\`), \`${sentiment.omittedCount}\` Omitted.`,
    ''
  );
  for (const sov of sentiment.headToHeadSov) {
    lines.push(
      `- **${sov.entityName}${sov.isTargetBrand ? ' (Your Brand)' : ''}:** \`${sov.shareOfVoicePct}%\` Share of Voice (\`${sov.mentions}\` mention(s))`
    );
  }

  lines.push(
    '',
    `## 4. Crawler Access, HTML Readability & Protocol Feeds`,
    `- **AI Bot Access:** ${botRows.map(([b, ok]) => `\`${b}: ${ok ? '200 ALLOWED' : '403 BLOCKED'}\``).join(' · ')}`,
    `- **Protocol Endpoints:** \`/llms.txt: ${domain.llms_txt_status}\` · \`/agents.md: ${domain.agents_md_status}\`${domain.is_shopify ? ` · \`Shopify MCP: ${domain.shopify_mcp_status}\`` : ''}`
  );
  if (params.crawlerReadability) {
    lines.push(
      `- **Raw HTML Readability:** \`${params.crawlerReadability.status.toUpperCase()}\` — \`${params.crawlerReadability.signalToHtmlPct}%\` signal density (\`${params.crawlerReadability.visibleWordCount}\` words, ~\`${params.crawlerReadability.estimatedTokens}\` tokens).`
    );
  }

  lines.push('', `## 5. Hallucination Watchdog vs. Verified Brand Truth`);
  if (allHallucinations.length === 0) {
    lines.push(
      `- Zero pricing or policy conflicts detected against verified ground truth (\`${domain.brand_truth_sheet.verified_pricing_summary || 'verified catalog'}\`).`
    );
  } else {
    for (const h of allHallucinations.slice(0, 6)) {
      lines.push(
        `- **[${h.severity.toUpperCase()} · ${h.category.toUpperCase()}]** AI Claim: *"${h.claim_text}"* -> Verified Truth: **${h.verified_truth}**`
      );
    }
  }

  lines.push('', `## 6. AI Shopping & Offer Attribute Matrix`);
  for (const attr of commerce.attributes) {
    lines.push(
      `- **[${attr.liveOnSite ? 'LIVE' : attr.readyInBundle ? 'STAGED IN BUNDLE' : 'ACTION NEEDED'}]** **${attr.label}:** ${attr.detail}`
    );
  }

  lines.push('', `## 7. Categorized Citation Gap Sources`);
  if (rankedSources.length === 0) {
    lines.push(`- Add custom buyer prompts in Console Step 3 to map external citation URLs.`);
  } else {
    for (const src of rankedSources.slice(0, 8)) {
      lines.push(
        `- **${src.sourceHost}** (\`${src.sourceCategoryLabel}\` · \`${src.ownership.toUpperCase()}\` · cited by ${src.enginesCiting.map((e) => e.toUpperCase()).join(', ')}): ${src.recommendedAction}${src.urls[0] ? ` — ${src.urls[0]}` : ''}`
      );
    }
  }

  if (suggested.length > 0) {
    lines.push('', `## 8. Priority Funnel Prompts to Track Next`);
    for (const item of suggested.slice(0, 5)) {
      lines.push(
        `- **[${item.stageLabel} · ${item.isBranded ? 'BRANDED' : 'UNBRANDED'}]** "${item.promptText}"`
      );
    }
  }

  return enforceQualityGate95(lines.join('\n'), 'agents_md');
}

export type AiRemediationTargetEnv =
  | 'coding_agent'
  | 'chat_assistant'
  | 'shopify_liquid'
  | 'wordpress_cms'
  | 'webflow_cms'
  | 'wix_squarespace_framer';

export function buildAiRemediationMasterPrompt(params: {
  domain: Pick<
    DomainRow,
    | 'brand_name'
    | 'domain_url'
    | 'is_shopify'
    | 'shopify_mcp_status'
    | 'agents_md_status'
    | 'llms_txt_status'
    | 'robots_ai_bot_status'
    | 'brand_truth_sheet'
    | 'visibility_score'
    | 'accuracy_score'
  >;
  fixes: Array<
    Pick<
      GeneratedFixRow,
      | 'fix_type'
      | 'title'
      | 'content_payload'
      | 'is_applied'
      | 'natural_quality_score'
    >
  >;
  snapshots?: SnapshotOrScanItem[];
  crawlerReadability?: CrawlerReadabilityReport | null;
  targetEnv?: AiRemediationTargetEnv;
}): EnforcedQualityArtifact {
  const { domain, fixes } = params;
  const mode: AiRemediationTargetEnv =
    params.targetEnv ?? (domain.is_shopify ? 'shopify_liquid' : 'coding_agent');

  const cleanHost =
    domain.domain_url
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0] ?? domain.domain_url;

  const normalizedSnaps = (params.snapshots ?? []).map(normalizeSnapshotLike);
  const allHallucinations = normalizedSnaps.flatMap(
    (s) => s.hallucinationDetails
  );
  const commerce = evaluateCommerceAttributeReadiness({ domain, fixes });

  const blockedBots: string[] = [];
  if (!domain.robots_ai_bot_status.GPTBot) blockedBots.push('GPTBot');
  if (!domain.robots_ai_bot_status['OAI-SearchBot']) {
    blockedBots.push('OAI-SearchBot');
  }
  if (!domain.robots_ai_bot_status.PerplexityBot) {
    blockedBots.push('PerplexityBot');
  }
  if (!domain.robots_ai_bot_status.ClaudeBot) blockedBots.push('ClaudeBot');
  if (!domain.robots_ai_bot_status['Google-Extended']) {
    blockedBots.push('Google-Extended');
  }

  const onSiteFixes = fixes.filter(
    (f) => f.fix_type !== 'citation_outreach_brief'
  );
  const pendingFixes = onSiteFixes.filter((f) => !f.is_applied);
  const fixesToInclude = pendingFixes.length > 0 ? pendingFixes : onSiteFixes;

  const isNoRootFileBuilder =
    mode === 'webflow_cms' || mode === 'wix_squarespace_framer';

  const roleHeader =
    mode === 'shopify_liquid'
      ? `Act as a Senior Shopify Liquid & Technical SEO Engineer working on the Online Store 2.0 theme for **${domain.brand_name}** (\`https://${cleanHost}\`). Apply every AI Search & Agent Readiness fix below without altering existing visual styling, cart drawers, or checkout flows.`
      : mode === 'wordpress_cms'
        ? `Act as my Senior WordPress & Technical SEO Engineer for **${domain.brand_name}** (\`https://${cleanHost}\`). Walk me through exact, step-by-step WordPress Admin clicks (using WPCode / Insert Headers & Footers, RankMath or Yoast SEO, Elementor/Gutenberg, or root file upload) to publish every verified fix below without touching PHP theme files unless requested.`
        : mode === 'webflow_cms'
          ? `Act as my Senior Webflow & Technical SEO Specialist for **${domain.brand_name}** (\`https://${cleanHost}\`). Because Webflow does not host arbitrary root \`.md\` files natively, guide me step by step using **Site Settings -> Custom Code -> Head Code**, a clean static Webflow page at \`/ai-facts\` wrapped in \`<article class="verisource-ai-facts">\`, and **Site Settings -> Publishing -> 301 Redirects** (\`/llms.txt\` -> \`/ai-facts\` and \`/agents.md\` -> \`/ai-facts\`).`
          : mode === 'wix_squarespace_framer'
            ? `Act as my Senior No-Code Website & AI Search Specialist for **${domain.brand_name}** (\`https://${cleanHost}\`). Ask me whether my site runs on **Wix**, **Squarespace**, or **Framer** if I haven't confirmed yet—then give me exact click-by-click dashboard steps using Header Code Injection (\`<script type="application/ld+json">\` + \`<link rel="alternate" type="text/markdown" href="/ai-facts" />\`), one public \`/ai-facts\` page containing \`<article class="verisource-ai-facts">\`, and 301 URL redirects for \`/llms.txt\` and \`/agents.md\` -> \`/ai-facts\`.`
            : mode === 'chat_assistant'
              ? `Act as my Senior Web Implementation Engineer for **${domain.brand_name}** (\`https://${cleanHost}\`). If I have not told you which CMS or platform powers my site yet (WordPress, Webflow, Framer, Squarespace, Wix, Shopify, Next.js, or custom HTML), ask me first—then give me exact step-by-step instructions to publish every verified fix block below.`
              : `Act as a Principal Full-Stack & Technical SEO Engineer working directly inside my codebase for **${domain.brand_name}** (\`https://${cleanHost}\`). First inspect my repository structure to detect the framework (Next.js App Router, Pages Router, Astro, Remix, SvelteKit, Nuxt, or static HTML), then implement every AI Search & Agent Readiness fix below without changing existing UI layouts or breaking the build.`;

  const lines: string[] = [
    `# AI Search & Agent Remediation Prompt — ${domain.brand_name} (${cleanHost})`,
    '',
    roleHeader,
    '',
    `## 1. Strict Non-Hallucination Rules`,
    `- Use **ONLY** the verified Brand Truth facts below. Do **NOT** invent prices, discounts, free-shipping thresholds, locations, or features.`,
    `- **Core Offering:** ${domain.brand_truth_sheet.core_offering || `${domain.brand_name} products and services.`}`,
    `- **Verified Pricing:** ${domain.brand_truth_sheet.verified_pricing_summary || 'Refer strictly to live published pricing on site.'}`,
    `- **Fulfillment / Coverage:** ${domain.brand_truth_sheet.shipping_or_service_area || 'Refer strictly to live published coverage terms.'}`,
  ];

  if (domain.brand_truth_sheet.discontinued_or_false_claims_to_flag.length > 0) {
    lines.push(
      `- **Explicit Exclusions (Never Claim These):** ${domain.brand_truth_sheet.discontinued_or_false_claims_to_flag.join(' | ')}`
    );
  }

  lines.push(
    '',
    `## 2. Issues Found on https://${cleanHost} (Current Score: ${domain.visibility_score}/100 Visibility · ${domain.accuracy_score}% Accuracy)`
  );

  if (blockedBots.length > 0 || domain.robots_ai_bot_status.waf_blocked) {
    lines.push(
      `- **[CRITICAL · CRAWLER ACCESS]** Blocked AI bots detected: \`${blockedBots.join(', ') || 'Edge WAF HTTP 403'}\`. Update \`robots.txt\` so \`GPTBot\`, \`OAI-SearchBot\`, \`PerplexityBot\`, \`ClaudeBot\`, and \`Google-Extended\` have \`Allow: /\` on public marketing/catalog pages (keep \`/admin\`, \`/account\`, and \`/checkout\` disallowed).`
    );
  } else {
    lines.push(
      `- **[PASS · CRAWLER ACCESS]** \`GPTBot\`, \`OAI-SearchBot\`, \`PerplexityBot\`, \`ClaudeBot\`, and \`Google-Extended\` are allowed. Do not add restrictive wildcard blocks to \`robots.txt\`.`
    );
  }

  if (params.crawlerReadability) {
    if (params.crawlerReadability.status === 'csr_js_trap') {
      lines.push(
        `- **[CRITICAL · JS RENDERING TRAP]** Homepage currently returns a client-side JS shell (\`${params.crawlerReadability.visibleWordCount}\` visible words, \`${params.crawlerReadability.signalToHtmlPct}%\` signal density). Non-JS AI crawlers skip empty \`<div id="root">\` shells. Render core H1/H2 headings, product/service copy, and pricing in server-rendered HTML (\`SSR\`/\`SSG\`).`
      );
    } else if (params.crawlerReadability.status === 'low_signal_bloat') {
      lines.push(
        `- **[WARN · HTML SIGNAL DENSITY]** Raw HTML has \`${params.crawlerReadability.signalToHtmlPct}%\` text-to-markup density. Keep core entity facts, pricing, and FAQs inside semantic \`<main>\`, \`<article>\`, and \`<section>\` landmarks.`
      );
    }
  }

  if (allHallucinations.length > 0) {
    for (const h of allHallucinations.slice(0, 5)) {
      lines.push(
        `- **[${h.severity.toUpperCase()} · FALSE AI CLAIM TO CORRECT]** AI engines currently tell buyers: *"${h.claim_text}"* -> Correct on-site copy and schema to state: **${h.verified_truth}**.`
      );
    }
  }

  const missingAttrs = commerce.attributes.filter((a) => !a.liveOnSite);
  if (missingAttrs.length > 0) {
    lines.push(
      `- **[AI SHOPPING & OFFER GAPS]** Missing live signals (${missingAttrs.length}/${commerce.totalCount}): ${missingAttrs.map((a) => a.label).join('; ')}.`
    );
  }

  lines.push('', `## 3. Exact Verified Artifacts to Implement`);

  if (isNoRootFileBuilder) {
    lines.push(
      '',
      `### No-Code Builder Setup Note (\`/ai-facts\` + \`<head>\` Alternate Tag)`,
      `Because Webflow, Wix, Squarespace, and Framer do not upload raw \`.md\` files to \`/\`, publish a clean public page at \`https://${cleanHost}/ai-facts\` containing an HTML Embed wrapped in \`<article class="verisource-ai-facts">...</article>\` with both your \`/agents.md\` rules and \`/llms.txt\` links below, add \`<link rel="alternate" type="text/markdown" href="/ai-facts" title="${domain.brand_name} Verified AI Truth" />\` inside your site-wide \`<head>\` custom code, and set 301 redirects from \`/llms.txt\` -> \`/ai-facts\` and \`/agents.md\` -> \`/ai-facts\`. Verisource's **Verify Live Fixes** scanner natively recognizes this setup.`
    );
  }

  if (blockedBots.length > 0) {
    lines.push(
      '',
      `### Step A — Allow AI Search Crawlers in \`robots.txt\``,
      'Append or merge these rules into `/robots.txt`:',
      '```txt',
      ...['GPTBot', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended'].flatMap(
        (bot) => [`User-agent: ${bot}`, 'Allow: /', '']
      ),
      `Sitemap: https://${cleanHost}/sitemap.xml`,
      '```'
    );
  }

  fixesToInclude.forEach((fix, idx) => {
    const stepNum = idx + 1;
    let placementInstruction = '';
    let codeFenceLang = 'markdown';

    switch (fix.fix_type) {
      case 'json_ld_schema':
        codeFenceLang = 'json';
        placementInstruction =
          mode === 'shopify_liquid'
            ? `Inject inside \`layout/theme.liquid\` immediately before \`</head>\` wrapped in \`<script type="application/ld+json">...</script>\`.`
            : mode === 'wordpress_cms'
              ? `In WordPress Admin, open **WPCode -> Header & Footer -> Header** (or Elementor Custom Code -> \`<head>\`) and paste wrapped in \`<script type="application/ld+json">...</script>\`.`
              : mode === 'webflow_cms'
                ? `In Webflow **Site Settings -> Custom Code -> Head Code**, paste wrapped in \`<script type="application/ld+json">...</script>\` plus \`<link rel="alternate" type="text/markdown" href="/ai-facts" />\`, then Publish.`
                : mode === 'wix_squarespace_framer'
                  ? `Paste into site-wide Header Code Injection (**Squarespace:** Website Tools -> Code Injection -> Header; **Wix:** Settings -> Custom Code -> Head; **Framer:** Site Settings -> Custom Code -> End of \`<head>\`) wrapped in \`<script type="application/ld+json">...</script>\` alongside \`<link rel="alternate" type="text/markdown" href="/ai-facts" />\`.`
                  : `Render in the root document \`<head>\` (e.g. \`app/layout.tsx\`, \`index.html\`, or CMS Header Code) inside \`<script type="application/ld+json">\`.`;
        break;
      case 'llms_txt':
        codeFenceLang = 'markdown';
        placementInstruction =
          mode === 'shopify_liquid'
            ? `Serve at \`https://${cleanHost}/llms.txt\` via edge route or publish at \`/pages/llms\` with a URL redirect from \`/llms.txt\`.`
            : mode === 'wordpress_cms'
              ? `Upload as \`llms.txt\` in your WordPress public web root (via File Manager / SFTP), or include inside an \`<article class="verisource-ai-facts">\` page at \`/ai-facts\` with a 301 redirect from \`/llms.txt\` -> \`/ai-facts\`.`
              : isNoRootFileBuilder
                ? `Include inside your \`<article class="verisource-ai-facts">\` HTML Embed on \`https://${cleanHost}/ai-facts\` and add a 301 redirect from \`/llms.txt\` -> \`/ai-facts\`.`
                : `Create a static file or route at \`/llms.txt\` (\`public/llms.txt\` or \`app/llms.txt/route.ts\`) returning \`Content-Type: text/plain; charset=utf-8\`.`;
        break;
      case 'shopify_agents_liquid':
        codeFenceLang = 'liquid';
        placementInstruction = `Save as \`templates/agents.md.liquid\` (or publish verified facts at \`/pages/ai-facts\`) and add \`<link rel="alternate" type="text/markdown" href="/pages/ai-facts" title="${domain.brand_name} Verified AI Truth" />\` inside \`layout/theme.liquid\` \`<head>\`.`;
        break;
      case 'agents_md':
        codeFenceLang = 'markdown';
        placementInstruction =
          mode === 'wordpress_cms'
            ? `Upload as \`agents.md\` in your WordPress web root (or publish inside \`<article class="verisource-ai-facts">\` on \`/ai-facts\`) and add \`<link rel="alternate" type="text/markdown" href="/agents.md" />\` (or \`href="/ai-facts"\`) in \`<head>\`.`
            : isNoRootFileBuilder
              ? `Render inside \`<article class="verisource-ai-facts">...</article>\` on \`https://${cleanHost}/ai-facts\`, add \`<link rel="alternate" type="text/markdown" href="/ai-facts" />\` in \`<head>\`, and 301-redirect \`/agents.md\` -> \`/ai-facts\`.`
              : `Serve at \`https://${cleanHost}/agents.md\` (\`public/agents.md\` or \`app/agents.md/route.ts\` with \`Content-Type: text/markdown; charset=utf-8\`) and add \`<link rel="alternate" type="text/markdown" href="/agents.md" />\` in \`<head>\`.`;
        break;
      case 'fanout_faq_block':
        codeFenceLang = 'markdown';
        placementInstruction = `Add these Answer-First buyer Q&As to a visible FAQ section on the homepage or pricing page so visible copy matches the \`FAQPage\` JSON-LD graph.`;
        break;
      default:
        codeFenceLang = 'markdown';
        placementInstruction = `Publish this verified artifact on \`https://${cleanHost}\`.`;
    }

    lines.push(
      '',
      `### Artifact ${stepNum}: ${fix.title} ${fix.is_applied ? '(Already Live — Verify Integrity)' : '(Pending — Implement Now)'}`,
      `**Where to place it:** ${placementInstruction}`,
      `\`\`\`${codeFenceLang}`,
      fix.content_payload.trim(),
      `\`\`\``
    );
  });

  lines.push(
    '',
    `### Hosted Brand Truth \`/mcp\` + W3C Chrome \`WebMCP\` (\`navigator.modelContext\`) Bridge`,
    `**Where to place it:** Add these 2 tags inside your site-wide \`<head>\` right below your \`JSON-LD\` script so Streamable HTTP agents (\`https://mcp.verisource.dev/b/${cleanHost}/mcp\`) and Chrome/Edge in-browser \`WebMCP\` agents query ${domain.brand_name}'s verified pricing and policy rules directly:`,
    '```html',
    `<link rel="mcp" href="https://mcp.verisource.dev/b/${cleanHost}/mcp" title="${domain.brand_name.replace(/"/g, '')} Verified AI Agent MCP" />`,
    `<script src="https://mcp.verisource.dev/b/${cleanHost}/webmcp.js" data-vs-domain="${cleanHost}" defer></script>`,
    '```'
  );

  lines.push(
    '',
    `## 4. Verification Checklist Before Finishing`,
    `1. Validate every \`application/ld+json\` payload with \`JSON.parse()\` to guarantee valid JSON syntax.`,
    mode === 'coding_agent'
      ? `2. Run the project typecheck/build command to confirm zero regressions, and verify \`/llms.txt\`, \`/agents.md\`, and homepage \`JSON-LD\` resolve with HTTP \`200\`.`
      : isNoRootFileBuilder
        ? `2. Confirm \`https://${cleanHost}/ai-facts\` is published publicly, \`<link rel="alternate" type="text/markdown" href="/ai-facts" />\` is present in \`<head>\`, and click **Verify Live Fixes** inside Verisource Step 02.`
        : `2. Tell me the exact URLs to test in my browser (\`https://${cleanHost}/\`, \`https://${cleanHost}/llms.txt\`, \`https://${cleanHost}/agents.md\`) once I paste each block, then remind me to click **Verify Live Fixes** in Verisource Step 02.`,
    `3. Confirm zero unverified pricing or discontinued product claims appear anywhere in the added code.`
  );

  return enforceQualityGate95(lines.join('\n'), 'agents_md');
}

import { NextResponse } from 'next/server';
import {
  AUREA_DOMAIN_ID,
  matchesPublicHostname,
  normalizePublicDomain,
  PATIENT_ZERO_DOMAINS,
  runDomainReadinessScan,
  type ReadinessScanSummary,
} from '@verisource/core-geo';
import {
  getGraderCacheMap,
  getGraderIpMap,
  getServiceSupabaseClient,
  resolveAuthenticatedProfile,
} from '../../../lib/data-store';

export const maxDuration = 60;

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

const AUTOMATED_GRADER_CRAWLER_RE =
  /\b(googlebot|bingbot|gptbot|oai-searchbot|perplexitybot|claudebot|anthropic-ai|google-extended|bytespider|amazonbot|meta-externalagent|ahrefsbot|semrushbot|mj12bot|dotbot|yandexbot|baiduspider|duckduckbot|applebot|slurp|petalbot|dataforseobot|scrapy|slackbot|linkedinbot|twitterbot|facebookexternalhit|discordbot|whatsapp)\b/i;

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

async function persistGraderScanTelemetry(
  request: Request,
  summary: ReadinessScanSummary,
  rawSource?: string,
  cached = false
): Promise<void> {
  try {
    const supabase = getServiceSupabaseClient();
    if (!supabase) return;

    const auth = await resolveAuthenticatedProfile(request).catch(() => null);
    const isPatientZero = PATIENT_ZERO_DOMAINS.some((d) =>
      matchesPublicHostname(d.domain_url, summary.hostname)
    );

    const pillarsPassed = Array.isArray(
      summary.jsonLdReadiness?.missingAiGraphPillars
    )
      ? Math.max(0, 3 - summary.jsonLdReadiness.missingAiGraphPillars.length)
      : summary.jsonLdCount > 0
        ? 1
        : 0;

    // 1. If an authenticated free-tier user scans a domain (e.g. inside /dashboard #vs-free-account-prescan),
    // save or update their 1 preview domain in public.domains so it persists across sessions and upgrades.
    if (auth && auth.profile.plan_tier === 'free' && !isPatientZero) {
      const { data: existingDomains } = await supabase
        .from('domains')
        .select('id')
        .eq('user_id', auth.profile.id)
        .order('created_at', { ascending: true })
        .limit(1);

      const nowIso = new Date().toISOString();
      const domainPayload = {
        user_id: auth.profile.id,
        domain_url: `https://${summary.hostname}`,
        brand_name: summary.brandName,
        is_shopify: summary.isShopify,
        shopify_mcp_status: summary.shopifyMcpStatus,
        agents_md_status: summary.agentsMdStatus,
        llms_txt_status: summary.llmsTxtStatus,
        robots_ai_bot_status: summary.robotsAiBotStatus,
        visibility_score: summary.visibilityScore,
        accuracy_score: summary.accuracyScore,
        last_scanned_at: nowIso,
      };

      const existingId = existingDomains?.[0]?.id;
      if (existingId) {
        await supabase
          .from('domains')
          .update(domainPayload)
          .eq('id', existingId);
      } else {
        await supabase.from('domains').insert(domainPayload);
      }
    }

    // Skip logging repeat cached hits for anonymous visitors unless signed in
    if (cached && !auth) return;
    if (isPatientZero && !auth) return;

    const scanSource =
      typeof rawSource === 'string' && /^[a-z0-9_-]{2,32}$/i.test(rawSource)
        ? rawSource
        : auth
          ? 'dashboard_prescan'
          : 'web_grader';
    const referer = (request.headers.get('referer') ?? '').slice(0, 240) || null;

    const { error: scanInsertErr } = await supabase.from('grader_scans').insert({
      hostname: summary.hostname,
      brand_name: summary.brandName,
      visibility_score: summary.visibilityScore,
      detected_platform: summary.detectedPlatform ?? null,
      is_shopify: summary.isShopify,
      llms_txt_status: summary.llmsTxtStatus,
      agents_md_status: summary.agentsMdStatus,
      json_ld_pillars_passed: pillarsPassed,
      waf_blocked: Boolean(summary.robotsAiBotStatus?.waf_blocked),
      scan_source: scanSource,
      user_id: auth?.profile.id ?? null,
      user_email: auth?.profile.email ?? null,
      referrer: referer,
    });

    // Zero-migration fallback: if grader_scans DDL has not been run yet in Supabase SQL Editor,
    // record the scan event against the earliest existing domain row in ai_attribution_events so 0 leads are lost.
    if (scanInsertErr) {
      const { data: fallbackDom } = await supabase
        .from('domains')
        .select('id')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();
      const targetDomainId = fallbackDom?.id ?? AUREA_DOMAIN_ID;
      const tag = auth?.profile.email
        ? `&user=${encodeURIComponent(auth.profile.email)}`
        : '';
      await supabase.from('ai_attribution_events').insert({
        domain_id: targetDomainId,
        event_type: 'ai_referral_visit',
        source_engine: `grader:${scanSource}`,
        landing_path: `/grader/${summary.hostname}?score=${summary.visibilityScore}&platform=${encodeURIComponent(
          summary.detectedPlatform ?? 'unknown'
        )}&pillars=${pillarsPassed}${tag}`.slice(0, 240),
      });
    }
  } catch {
    // Non-blocking telemetry guard: never fail a visitor's free scan on DB error
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const rawUa = request.headers.get('user-agent') ?? '';
  if (AUTOMATED_GRADER_CRAWLER_RE.test(rawUa)) {
    return NextResponse.json(
      {
        error: 'AUTOMATED_CRAWLER_BLOCKED',
        message: 'Automated crawlers cannot trigger live grader scans.',
      },
      { status: 403, headers: CORS_HEADERS }
    );
  }
  try {
    const body = (await request.json()) as {
      domain?: string;
      forceRefresh?: boolean;
      source?: string;
    };
    if (!body.domain || typeof body.domain !== 'string') {
      return NextResponse.json(
        {
          error: 'INVALID_DOMAIN',
          message: 'Enter a valid public domain (e.g. yourcompany.com).',
        },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const normalized = normalizePublicDomain(body.domain);
    const cacheMap = getGraderCacheMap();
    const cached = cacheMap.get(normalized.hostname);

    if (!body.forceRefresh && cached && cached.expiresAt > Date.now()) {
      const cachedSummary = cached.data as ReadinessScanSummary;
      await persistGraderScanTelemetry(request, cachedSummary, body.source, true);
      return NextResponse.json(
        {
          ...cachedSummary,
          cached24h: true,
        },
        { headers: CORS_HEADERS }
      );
    }

    const isPatientZeroSample = PATIENT_ZERO_DOMAINS.some((d) =>
      matchesPublicHostname(d.domain_url, normalized.hostname)
    );

    // Rate-limit custom unauthenticated scans to 5/IP/day (and cap forceRefresh cache-busts at 15/IP/day even on sample domains)
    if (!isPatientZeroSample || Boolean(body.forceRefresh)) {
      const ip =
        request.headers.get('cf-connecting-ip') ??
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        '127.0.0.1';
      const today = new Date().toISOString().slice(0, 10);
      const ipMap = getGraderIpMap();
      const bucketKey = isPatientZeroSample ? `refresh:${ip}` : ip;
      const dailyLimit = isPatientZeroSample ? 15 : 5;
      const entry = ipMap.get(bucketKey);
      const used = entry && entry.day === today ? entry.count : 0;

      if (used >= dailyLimit) {
        return NextResponse.json(
          {
            error: 'FREE_SCAN_LIMIT_REACHED',
            message:
              'Daily unauthenticated scan limit reached. Activate a full domain audit + all 1-click fixes for $19 (credited toward any monthly plan within 14 days).',
          },
          { status: 429, headers: CORS_HEADERS }
        );
      }
      ipMap.set(bucketKey, { day: today, count: used + 1 });
    }

    const summary = await runDomainReadinessScan(normalized.origin);
    cacheMap.set(normalized.hostname, {
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      data: summary,
    });

    await persistGraderScanTelemetry(request, summary, body.source, false);

    console.info(
      JSON.stringify({
        event: 'verisource_grader_scan',
        hostname: summary.hostname,
        visibilityScore: summary.visibilityScore,
        detectedPlatform: summary.detectedPlatform,
        brandMentioned: summary.samplePromptResult.brandMentioned,
        cached: false,
      })
    );

    return NextResponse.json(
      { ...summary, cached24h: false },
      { headers: CORS_HEADERS }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to scan domain readiness.';
    return NextResponse.json(
      { error: 'SCAN_FAILED', message },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}

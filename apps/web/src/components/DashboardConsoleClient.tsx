'use client';

import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  buildAgencyColdOutreachNote,
  buildAgencyColdOutreachSequence,
  buildAgencyEngagementBatchCsv,
  buildAiAttributionSnippet,
  buildAiRemediationMasterPrompt,
  buildAnalyticsInstallAiPrompt,
  buildBatchOutreachMarkdown,
  buildBrandHeadEmbedSnippet,
  buildCitationAnswerPageBundle,
  buildCitationGapActionPlaybookMarkdown,
  buildEdgeBotCrawlerSnippet,
  buildExecutiveAuditReportMarkdown,
  buildFollowUpVerificationAiPrompt,
  buildHostedBrandMcpUrls,
  buildImplementationBundleMarkdown,
  buildLinkedinConnectionNote195,
  buildMcpClientSetupBundle,
  buildPlainEnglishSiteDiagnosis,
  buildPublicAiPromptTeaser,
  buildShopifyCustomerEventsPixel,
  buildSubscriberReferralBundle,
  buildTargetedCitationOutreachDraft,
  buildWarmEngagementFollowUp,
  buildWhiteLabelExecutiveBriefMarkdown,
  computeShopifyCheckoutKey,
  deriveWorkspacePartnerSlug,
  evaluateCommerceAttributeReadiness,
  evaluatePublishedCitationPage,
  extractProspectCsvDomains,
  filterAndRankPitchReports,
  formatDomainReportScheduleLabel,
  generateSuggestedBuyerPrompts,
  getPromptIntentMeta,
  getWebsitePlatformMeta,
  isPlanEntitledForHostedBrandMcp,
  MCP_CLIENT_APP_OPTIONS,
  normalizeDomainReportSchedule,
  normalizePublicDomain,
  rankCitationGapSources,
  resolveInitialDomainScoreDeltas,
  SUBSCRIBER_REFERRAL_DESTINATIONS,
  summarizeBrandSentimentAndSov,
  summarizeEngineCitationShare,
  summarizePitchEngagementCounts,
  WEEKDAY_NAMES,
  type AgencyPitchReportRow,
  type AiAttributionEventRow,
  type AiRemediationTargetEnv,
  type CitationPageBlueprintType,
  type CitationSnapshotRow,
  type CompetitorTechnicalXrayReport,
  type CrawlerReadabilityReport,
  type DigestFrequency,
  type DomainReportSchedule,
  type DomainRow,
  type GeneratedFixRow,
  type LiveFixVerificationReport,
  type McpApiKeyRow,
  type McpClientAppId,
  type PitchEngagementFilter,
  type PlainDiagnosisActionTarget,
  type ProfileRow,
  type QualityRubricBreakdown,
  type ReadinessScanSummary,
  type RecommendedRemediationEnv,
  type ScoreDeltaSummary,
  type SiteHealthScanReport,
  type SubPageBotInspectionReport,
  type SubscriberReferralDestinationId,
  type TrackedPromptRow,
  type WebsitePlatformId,
} from '@verisource/core-geo';
import {
  CodeArtifactCard,
  ConsoleQuickJumpBar,
  ConsoleZoneHeader,
  GuidedExplainerBanner,
  MetricLedgerCell,
  StatusBadge,
  ThreeTabShell,
  UxModeSwitch,
  type ThreeTabId,
  type UxMode,
} from '@verisource/ui';

function describeFixPlainly(fixType: string): string {
  switch (fixType) {
    case 'json_ld_schema':
      return 'What it is: Hidden business fact-sheet code (JSON-LD) so ChatGPT, Google, and Perplexity read your real prices, products, and FAQs.';
    case 'shopify_agents_liquid':
      return 'What it is: Shopify theme rulebook that gives AI shopping assistants your verified catalog, prices, and shipping rules.';
    case 'agents_md':
      return 'What it is: Easy-to-read instruction manual (/agents.md) telling AI bots what you sell and what false claims to reject.';
    case 'llms_txt':
      return 'What it is: Clean 1-page directory (/llms.txt) of your key pages and policies built specifically for AI search bots.';
    case 'fanout_faq_block':
      return 'What it is: Ready-to-publish Q&A section answering the exact questions buyers ask AI engines in your niche.';
    case 'citation_outreach_brief':
      return 'What it is: Short founder note to get your business added to third-party review and comparison articles (not website code).';
    default:
      return 'Verified copy-paste website fix.';
  }
}

function whereFixGoesPlainly(fixType: string, isShopify: boolean): string {
  switch (fixType) {
    case 'json_ld_schema':
      return isShopify
        ? 'Where it goes: Inside layout/theme.liquid before </head> (or let the 1-Click AI Fix Prompt above install it).'
        : 'Where it goes: Inside your homepage <head> custom code settings (or let the 1-Click AI Fix Prompt above install it).';
    case 'shopify_agents_liquid':
      return 'Where it goes: Save as templates/agents.md.liquid in Shopify Online Store -> Themes -> Edit code (or paste the 1-Click AI Prompt above).';
    case 'agents_md':
      return 'Where it goes: Publish as a plain text file at yoursite.com/agents.md (or let the 1-Click AI Fix Prompt above create it).';
    case 'llms_txt':
      return 'Where it goes: Publish as a plain text file at yoursite.com/llms.txt (or let the 1-Click AI Fix Prompt above create it).';
    case 'fanout_faq_block':
      return 'Where it goes: Add to your homepage or /pricing FAQ section (or let the 1-Click AI Fix Prompt above add it).';
    case 'citation_outreach_brief':
      return 'Where it goes: Send via email or post on the third-party review source in Step 03 — do NOT paste onto your website.';
    default:
      return `Fix Type: ${fixType}`;
  }
}

const GENERIC_FREE_MAILBOX_HOSTS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'yahoo.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'freenet.de',
  'gmx.de',
  'web.de',
  'verisource.dev',
  'mosaicroasters.com',
  'aurearoasters.com',
]);

function extractSafeHandoffHostname(raw?: string): string | null {
  if (!raw) return null;
  try {
    return normalizePublicDomain(raw).hostname;
  } catch {
    return null;
  }
}

function extractCorporateDomainFromEmail(rawEmail?: string | null): string | null {
  if (!rawEmail || !rawEmail.includes('@')) return null;
  const host = rawEmail.trim().toLowerCase().split('@')[1]?.trim();
  if (!host || host.endsWith('.local') || GENERIC_FREE_MAILBOX_HOSTS.has(host)) {
    return null;
  }
  return extractSafeHandoffHostname(host);
}

export interface WorkspacePayload {
  mode: string;
  profile: ProfileRow;
  domains: DomainRow[];
  prompts: TrackedPromptRow[];
  snapshots: CitationSnapshotRow[];
  fixes: GeneratedFixRow[];
  attributionEvents: AiAttributionEventRow[];
  pitchReports: AgencyPitchReportRow[];
  mcpApiKeys: McpApiKeyRow[];
}

export function DashboardConsoleClient(props: {
  initialData: WorkspacePayload;
  initialDomainQuery?: string;
  initialTab?: string;
  initialPromptEnv?: string;
  upgradedPlan?: string;
  creditApplied?: boolean;
  trialActive?: boolean;
}): React.ReactElement {
  const [data, setData] = useState<WorkspacePayload>(props.initialData);
  const [selectedDomainId, setSelectedDomainId] = useState<string>(() => {
    if (props.initialDomainQuery) {
      const matched = props.initialData.domains.find((d) =>
        d.domain_url.toLowerCase().includes(props.initialDomainQuery!.toLowerCase())
      );
      if (matched) return matched.id;
    }
    return props.initialData.domains[0]?.id ?? '';
  });
  const [activeTab, setActiveTab] = useState<ThreeTabId>(() => {
    if (
      props.initialTab === 'tab1_visibility' ||
      props.initialTab === 'tab2_fixes' ||
      props.initialTab === 'tab3_offsite'
    ) {
      return props.initialTab;
    }
    return 'tab1_visibility';
  });
  const [uxMode, setUxMode] = useState<UxMode>('guided');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('vs_ux_mode');
      if (saved === 'guided' || saved === 'pro') {
        setUxMode(saved);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  function handleChangeUxMode(next: UxMode) {
    setUxMode(next);
    try {
      window.localStorage.setItem('vs_ux_mode', next);
    } catch {
      // Ignore storage restrictions
    }
  }
  const isGuided = uxMode === 'guided';

  // Domain lifecycle state
  const [newDomainUrl, setNewDomainUrl] = useState(() => {
    if (!props.initialDomainQuery) return '';
    const alreadyPresent = props.initialData.domains.some((d) =>
      d.domain_url.toLowerCase().includes(props.initialDomainQuery!.toLowerCase())
    );
    return alreadyPresent ? '' : props.initialDomainQuery;
  });
  const [addingDomain, setAddingDomain] = useState(false);
  const [rescanningDomain, setRescanningDomain] = useState(false);
  const [deletingDomain, setDeletingDomain] = useState(false);
  const [runningSiteHealth, setRunningSiteHealth] = useState(false);
  const [siteHealthByDomainId, setSiteHealthByDomainId] = useState<
    Record<string, SiteHealthScanReport>
  >({});
  const [dismissedHandoffHost, setDismissedHandoffHost] = useState<
    string | null
  >(null);
  const [dismissedTrialChecklist, setDismissedTrialChecklist] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(
    props.upgradedPlan
      ? props.trialActive
        ? `7-day free trial active: ${props.upgradedPlan.toUpperCase()}${
            props.initialDomainQuery ? ` for ${props.initialDomainQuery}` : ''
          } ($0.00 charged today · 1-click cancel anytime via Manage Billing).`
        : `Plan active: ${props.upgradedPlan.toUpperCase()}${
            props.initialDomainQuery ? ` for ${props.initialDomainQuery}` : ''
          }${
            props.creditApplied
              ? ' ($19 7-day Tripwire credit applied automatically).'
              : '.'
          }`
      : null
  );

  const activeDomain: DomainRow | undefined =
    data.domains.find((d) => d.id === selectedDomainId) ?? data.domains[0];

  // Truth sheet local editable state synced to activeDomain
  const [coreOffering, setCoreOffering] = useState(
    activeDomain?.brand_truth_sheet.core_offering ?? ''
  );
  const [pricingSummary, setPricingSummary] = useState(
    activeDomain?.brand_truth_sheet.verified_pricing_summary ?? ''
  );
  const [shippingSummary, setShippingSummary] = useState(
    activeDomain?.brand_truth_sheet.shipping_or_service_area ?? ''
  );
  const [exclusionsText, setExclusionsText] = useState(
    (
      activeDomain?.brand_truth_sheet.discontinued_or_false_claims_to_flag ?? []
    ).join('\n')
  );
  const [savingTruth, setSavingTruth] = useState(false);

  const initialSchedule = normalizeDomainReportSchedule(
    activeDomain?.brand_truth_sheet.report_schedule
  );
  const [reportFrequency, setReportFrequency] = useState<DigestFrequency>(
    initialSchedule.frequency
  );
  const [reportDayOfWeek, setReportDayOfWeek] = useState<number>(
    initialSchedule.day_of_week
  );
  const [reportDayOfMonth, setReportDayOfMonth] = useState<number>(
    initialSchedule.day_of_month
  );
  const [watchdogAlertsEnabled, setWatchdogAlertsEnabled] = useState<boolean>(
    initialSchedule.watchdog_alerts_enabled
  );
  const [savingReportSchedule, setSavingReportSchedule] = useState(false);

  const [gatePreviewDomain, setGatePreviewDomain] = useState<string>(
    () =>
      extractSafeHandoffHostname(props.initialDomainQuery) ??
      extractSafeHandoffHostname(props.initialData.domains[0]?.domain_url) ??
      (props.initialData.mode === 'plan_activation_required'
        ? extractCorporateDomainFromEmail(props.initialData.profile.email)
        : null) ??
      ''
  );
  const [gatePreviewLoading, setGatePreviewLoading] = useState(false);
  const [gatePreviewError, setGatePreviewError] = useState<string | null>(null);
  const [gatePreviewResult, setGatePreviewResult] =
    useState<ReadinessScanSummary | null>(null);
  const [gatePromptEnv, setGatePromptEnv] =
    useState<RecommendedRemediationEnv>('coding_agent');
  const [copiedGateStarterJsonLd, setCopiedGateStarterJsonLd] =
    useState(false);
  const gateAutoScannedRef = useRef(false);

  // Tab 3 Buyer Prompt tracking state
  const [newPromptText, setNewPromptText] = useState('');
  const [addingPrompt, setAddingPrompt] = useState(false);
  const [scanningSuggestedPrompt, setScanningSuggestedPrompt] = useState<
    string | null
  >(null);
  const [rescanningPromptId, setRescanningPromptId] = useState<string | null>(
    null
  );
  const [deletingPromptId, setDeletingPromptId] = useState<string | null>(null);
  const [attributionTab, setAttributionTab] = useState<
    'browser_pixel' | 'edge_crawler'
  >('browser_pixel');

  // Gate inline sign-in state (when unauthenticated on /dashboard)
  const [gateAuthMethod, setGateAuthMethod] = useState<
    'magic_link' | 'password'
  >('magic_link');
  const [gateEmail, setGateEmail] = useState('');
  const [gatePassword, setGatePassword] = useState('');
  const [gateSent, setGateSent] = useState(false);
  const [gateLoading, setGateLoading] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  // Tab 3 Agency White-Label Pitch generator state
  const [pitchInputMode, setPitchInputMode] = useState<'single' | 'batch'>(
    'single'
  );
  const [pitchDomain, setPitchDomain] = useState(
    () => extractSafeHandoffHostname(props.initialDomainQuery) ?? ''
  );
  const [batchPitchDomains, setBatchPitchDomains] = useState('');
  const [agencyName, setAgencyName] = useState(
    data.profile.agency_brand_name ?? 'Verisource Partner Agency'
  );
  const [agencyLogoUrl, setAgencyLogoUrl] = useState(
    data.profile.agency_logo_url ?? ''
  );
  const [agencyColor, setAgencyColor] = useState(
    data.profile.agency_primary_color ?? '#0A0E17'
  );
  const [agencyCtaUrl, setAgencyCtaUrl] = useState(
    data.profile.agency_cta_url ?? 'https://cal.com/verisource-demo/geo-audit'
  );
  const [generatingPitch, setGeneratingPitch] = useState(false);
  const [refreshingPitchSlug, setRefreshingPitchSlug] = useState<string | null>(
    null
  );
  const [copiedPitchSlug, setCopiedPitchSlug] = useState<string | null>(null);
  const [selectedPitchSlug, setSelectedPitchSlug] = useState<string>(
    () => props.initialData.pitchReports[0]?.share_slug ?? ''
  );

  // Tab 3 Subscriber 25% Partner Referral Hub state (M75)
  const [partnerSlugInput, setPartnerSlugInput] = useState<string>(() =>
    deriveWorkspacePartnerSlug({
      agencyBrandName: props.initialData.profile.agency_brand_name,
      primaryBrandName: props.initialData.domains[0]?.brand_name,
      primaryDomainUrl: props.initialData.domains[0]?.domain_url,
      email: props.initialData.profile.email,
    })
  );
  const [partnerDestId, setPartnerDestId] =
    useState<SubscriberReferralDestinationId>('benchmark_2026');
  const [activatingPartnerLink, setActivatingPartnerLink] = useState(false);
  const [partnerActivatedEmail, setPartnerActivatedEmail] = useState<
    string | null
  >(null);
  const [copiedPartnerUrl, setCopiedPartnerUrl] = useState(false);
  const [copiedPartnerShareNote, setCopiedPartnerShareNote] = useState(false);

  // Tab 1 Hallucination Drift Alert, Weekly Executive Digest & Shopify Checkout Pixel state
  const [sendingAlert, setSendingAlert] = useState(false);
  const [sendingDigest, setSendingDigest] = useState(false);
  const [verifyingFixes, setVerifyingFixes] = useState(false);
  const [lastFixVerification, setLastFixVerification] =
    useState<LiveFixVerificationReport | null>(null);
  const [scoreDeltaByDomainId, setScoreDeltaByDomainId] = useState<
    Record<string, ScoreDeltaSummary>
  >(() => resolveInitialDomainScoreDeltas(props.initialData.domains));
  const [crawlerReadabilityByDomainId, setCrawlerReadabilityByDomainId] =
    useState<Record<string, CrawlerReadabilityReport>>({});
  const [shopifyCheckoutKey, setShopifyCheckoutKey] = useState<string>('');
  const [attributionEventFilter, setAttributionEventFilter] = useState<
    'all' | 'bot_crawls' | 'human_referrals'
  >('all');
  const [sendingTestBotPing, setSendingTestBotPing] = useState(false);
  const initialValidEnv: AiRemediationTargetEnv | null =
    props.initialPromptEnv === 'coding_agent' ||
    props.initialPromptEnv === 'wordpress_cms' ||
    props.initialPromptEnv === 'webflow_cms' ||
    props.initialPromptEnv === 'wix_squarespace_framer' ||
    props.initialPromptEnv === 'shopify_liquid' ||
    props.initialPromptEnv === 'chat_assistant'
      ? props.initialPromptEnv
      : null;
  const appliedInitialEnvRef = React.useRef(false);
  const [aiPromptTargetEnv, setAiPromptTargetEnv] =
    useState<AiRemediationTargetEnv>(
      () =>
        initialValidEnv ??
        (activeDomain?.is_shopify ? 'shopify_liquid' : 'coding_agent')
    );
  const [detectedPlatformByDomainId, setDetectedPlatformByDomainId] = useState<
    Record<string, WebsitePlatformId>
  >({});
  const [copiedAiFixPrompt, setCopiedAiFixPrompt] = useState(false);
  const [expandedAiFixPrompt, setExpandedAiFixPrompt] = useState(false);
  const [copiedFollowUpPrompt, setCopiedFollowUpPrompt] = useState(false);
  const [expandedFollowUpPrompt, setExpandedFollowUpPrompt] = useState(false);
  const [citationBlueprintType, setCitationBlueprintType] =
    useState<CitationPageBlueprintType>('vs_competitor');
  const [customCitationRival, setCustomCitationRival] = useState('');
  const [customCitationPrompt, setCustomCitationPrompt] = useState('');
  const [copiedCitationPagePrompt, setCopiedCitationPagePrompt] =
    useState(false);
  const [copiedCitationPageMd, setCopiedCitationPageMd] = useState(false);
  const [expandedCitationPageStudio, setExpandedCitationPageStudio] =
    useState(false);
  const [studioCustomVerifyPath, setStudioCustomVerifyPath] = useState('');
  const [verifyingStudioPage, setVerifyingStudioPage] = useState(false);
  const [studioPageInspection, setStudioPageInspection] =
    useState<SubPageBotInspectionReport | null>(null);
  const [copiedStudioFollowUpPrompt, setCopiedStudioFollowUpPrompt] =
    useState(false);
  const [expandedStudioFollowUpPrompt, setExpandedStudioFollowUpPrompt] =
    useState(false);
  const [subPageInput, setSubPageInput] = useState(
    activeDomain?.is_shopify ? '/collections/all' : '/pricing'
  );
  const [inspectingSubPage, setInspectingSubPage] = useState(false);
  const [subPageReport, setSubPageReport] =
    useState<SubPageBotInspectionReport | null>(null);
  const [copiedSubPagePrompt, setCopiedSubPagePrompt] = useState(false);
  const [showSubPageRawStream, setShowSubPageRawStream] = useState(false);
  const [rivalXrayInput, setRivalXrayInput] = useState('');
  const [runningRivalXray, setRunningRivalXray] = useState(false);
  const [rivalXrayReport, setRivalXrayReport] =
    useState<CompetitorTechnicalXrayReport | null>(null);
  const [copiedOvertakePrompt, setCopiedOvertakePrompt] = useState(false);
  const [verifyingTracker, setVerifyingTracker] = useState(false);
  const [copiedTrackerFollowUpPrompt, setCopiedTrackerFollowUpPrompt] =
    useState(false);
  const [citationVerifyUrlInput, setCitationVerifyUrlInput] = useState('');
  const [verifyingCitationUrl, setVerifyingCitationUrl] = useState<
    string | null
  >(null);
  const [copiedCitationVerifyNote, setCopiedCitationVerifyNote] =
    useState(false);
  const [citationVerifyResult, setCitationVerifyResult] = useState<{
    citationUrl: string;
    sourceHost: string;
    sourceCategoryLabel: string;
    httpStatus: number | null;
    gptBotStatus: number | null;
    perplexityBotStatus: number | null;
    aiBotsAllowed: boolean;
    brandNameMentioned: boolean;
    domainLinkPresent: boolean;
    linkRelType: 'dofollow' | 'nofollow_or_ugc' | 'unlinked_text_only' | 'none';
    matchedAnchorHref: string | null;
    matchedSnippetExcerpt: string | null;
    overallStatus:
      | 'citation_live_linked'
      | 'mention_live_unlinked'
      | 'not_mentioned_yet'
      | 'bot_blocked_or_unreachable';
    statusHeadline: string;
    noteContent: string;
  } | null>(null);
  const [trackerVerifyResult, setTrackerVerifyResult] = useState<{
    hostname: string;
    httpStatus: number | null;
    detectedPlatform: WebsitePlatformId;
    detectedPlatformLabel: string;
    browserPixelLive: boolean;
    foreignTokenMismatch: boolean;
    referralEventsCount: number;
    conversionEventsCount: number;
    botCrawlEventsCount: number;
    overallStatus:
      | 'verified_live'
      | 'telemetry_active_sandbox'
      | 'token_mismatch'
      | 'not_installed_yet'
      | 'unreachable';
    statusHeadline: string;
    cmsTroubleshootingHint: string;
    promptContent: string;
  } | null>(null);
  const [lastAlertPreview, setLastAlertPreview] = useState<{
    kind?: 'drift' | 'weekly_digest';
    subject: string;
    text: string;
    html?: string;
    isWhiteLabel?: boolean;
    qualityScore: number;
    qualityBreakdown: QualityRubricBreakdown;
    mode: 'live_resend' | 'preview_dry_run';
    recipientEmail: string;
  } | null>(null);

  // Tab 3 MCP Key Minting, 5-Client Config Switcher & Live Connection Verifier state
  const [keyLabel, setKeyLabel] = useState('Cursor & Antigravity Agent Key');
  const [newlyMintedRawKey, setNewlyMintedRawKey] = useState<string | null>(
    null
  );
  const [mintingKey, setMintingKey] = useState(false);
  const [revokingKeyId, setRevokingKeyId] = useState<string | null>(null);
  const [selectedMcpClient, setSelectedMcpClient] =
    useState<McpClientAppId>('claude');
  const [copiedMcpRawKey, setCopiedMcpRawKey] = useState(false);
  const [copiedMcpStarterPrompt, setCopiedMcpStarterPrompt] = useState(false);
  const [mcpTestKeyInput, setMcpTestKeyInput] = useState('');
  const [verifyingMcpConnection, setVerifyingMcpConnection] = useState(false);
  const [mcpVerifyResult, setMcpVerifyResult] = useState<{
    ok: boolean;
    endpoint: string;
    endpointReachable: boolean;
    httpStatus: number;
    latencyMs: number;
    paidToolsEligible: boolean;
    upgradeRequired: boolean;
    upgradeHref: string | null;
    creditsUsed: number;
    creditsLimit: number;
    creditsRemaining: number;
    activeKeyCount: number;
    keyStatus:
      | 'verified_raw_key'
      | 'verified_workspace_ledger'
      | 'no_active_key'
      | 'invalid_or_revoked_key';
    matchedKeyPrefix: string | null;
    matchedKeyLabel: string | null;
    exposedTools: string[];
    readyForPaidTools: boolean;
    summaryMessage: string;
  } | null>(null);
  const [verifyingBrandMcp, setVerifyingBrandMcp] = useState(false);
  const [brandMcpVerifyResult, setBrandMcpVerifyResult] = useState<{
    entitled: boolean;
    upgradeRequired: boolean;
    upgradeHref: string | null;
    mcpEndpointUrl: string;
    webMcpScriptUrl: string;
    edgeHandshakeOk: boolean;
    edgeHttpStatus: number;
    exposedTools: string[];
    liveSiteEmbed: {
      hasLinkRelMcp: boolean;
      hasWebMcpScript: boolean;
      verifiedForPublicAgentAccess: boolean;
    };
    summaryMessage: string;
  } | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) return;

    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    let cancelled = false;

    async function syncWorkspaceForToken(token: string, email?: string | null) {
      if (cancelled) return;
      setAccessToken(token);
      setAuthEmail(email ?? null);
      try {
        document.cookie = `vs_access_token=${encodeURIComponent(
          token
        )}; Path=/; Max-Age=604800; SameSite=Lax`;
      } catch {
        // Ignore cookie write restrictions
      }
      try {
        const res = await fetch('/api/dashboard/state', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const payload = (await res.json()) as WorkspacePayload;
        if (cancelled) return;
        setData(payload);
        setScoreDeltaByDomainId((prev) => ({
          ...resolveInitialDomainScoreDeltas(payload.domains),
          ...prev,
        }));
        setSelectedDomainId((prev) => {
          if (props.initialDomainQuery) {
            const matchedQuery = payload.domains.find((d) =>
              d.domain_url
                .toLowerCase()
                .includes(props.initialDomainQuery!.toLowerCase())
            );
            if (matchedQuery) return matchedQuery.id;
          }
          if (payload.domains.some((d) => d.id === prev)) return prev;
          return payload.domains[0]?.id ?? '';
        });
        setSelectedPitchSlug((prev) => {
          if (payload.pitchReports.some((r) => r.share_slug === prev)) {
            return prev;
          }
          return payload.pitchReports[0]?.share_slug ?? '';
        });
        if (payload.profile.agency_brand_name) {
          setAgencyName(payload.profile.agency_brand_name);
        }
        if (payload.profile.agency_logo_url !== undefined) {
          setAgencyLogoUrl(payload.profile.agency_logo_url ?? '');
        }
        if (payload.profile.agency_primary_color) {
          setAgencyColor(payload.profile.agency_primary_color);
        }
        if (payload.profile.agency_cta_url) {
          setAgencyCtaUrl(payload.profile.agency_cta_url);
        }
      } catch {
        // Keep initial workspace fallback on transient network failure
      }
    }

    void supabase.auth.getSession().then(({ data: sessionData }) => {
      const s = sessionData.session;
      if (s?.access_token) {
        void syncWorkspaceForToken(s.access_token, s.user.email);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        void syncWorkspaceForToken(session.access_token, session.user.email);
      } else {
        setAccessToken(null);
        setAuthEmail(null);
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    try {
      document.cookie = 'vs_access_token=; Path=/; Max-Age=0; SameSite=Lax';
      document.cookie = 'vs_mock_session=; Path=/; Max-Age=0; SameSite=Lax';
    } catch {
      // Ignore cookie write restrictions
    }
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnonKey) {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      await supabase.auth.signOut();
    }
    window.location.href = '/login';
  }

  async function handleGateSignIn(e: React.FormEvent) {
    e.preventDefault();
    setGateError(null);
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const hasLiveAuth = Boolean(supabaseUrl && supabaseAnonKey);

    if (!hasLiveAuth) {
      document.cookie = 'vs_mock_session=owner; Path=/; SameSite=Lax';
      window.location.reload();
      return;
    }

    setGateLoading(true);
    try {
      const supabase = createClient(supabaseUrl!, supabaseAnonKey!);
      if (gateAuthMethod === 'password') {
        const { data: signInRes, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: gateEmail.trim(),
            password: gatePassword,
          });
        if (signInErr || !signInRes.session) {
          setGateError(
            signInErr?.message ??
              'Invalid email or password. Switch to 1-Click Email Link if you have not set a password.'
          );
        } else {
          document.cookie = `vs_access_token=${encodeURIComponent(
            signInRes.session.access_token
          )}; Path=/; Max-Age=604800; SameSite=Lax`;
          window.location.reload();
        }
        return;
      }

      const nextPath = `/dashboard${window.location.search || ''}`;
      const magicRes = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: gateEmail.trim(),
          nextPath,
        }),
      });
      const magicJson = (await magicRes.json().catch(() => ({}))) as {
        ok?: boolean;
        fallbackToClientOtp?: boolean;
        message?: string;
      };

      if (magicJson.ok) {
        setGateSent(true);
        return;
      }

      if (!magicJson.fallbackToClientOtp && !magicRes.ok) {
        setGateError(
          magicJson.message ??
            'Unable to send sign-in link right now. Please try again.'
        );
        return;
      }

      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: gateEmail.trim(),
        options: {
          emailRedirectTo: window.location.href,
        },
      });
      if (otpErr) {
        setGateError(otpErr.message);
      } else {
        setGateSent(true);
      }
    } catch {
      setGateError('Unable to authenticate right now. Please try again.');
    } finally {
      setGateLoading(false);
    }
  }

  useEffect(() => {
    setLastAlertPreview(null);
    setLastFixVerification(null);
    setSelectedEngineFilter('all');
    setCitationSourceFilter('all');
    setSelectedCitationSourceHost(null);
    setCopiedAiFixPrompt(false);
    setExpandedAiFixPrompt(false);
    setCopiedFollowUpPrompt(false);
    setExpandedFollowUpPrompt(false);
    setCustomCitationRival('');
    setCustomCitationPrompt('');
    setCopiedCitationPagePrompt(false);
    setCopiedCitationPageMd(false);
    setExpandedCitationPageStudio(false);
    setStudioCustomVerifyPath('');
    setStudioPageInspection(null);
    setCopiedStudioFollowUpPrompt(false);
    setExpandedStudioFollowUpPrompt(false);
    setSubPageReport(null);
    setCopiedSubPagePrompt(false);
    setShowSubPageRawStream(false);
    setSubPageInput(activeDomain?.is_shopify ? '/collections/all' : '/pricing');
    setRivalXrayInput('');
    setRivalXrayReport(null);
    setCopiedOvertakePrompt(false);
    setTrackerVerifyResult(null);
    setCopiedTrackerFollowUpPrompt(false);
    setCitationVerifyUrlInput('');
    setCitationVerifyResult(null);
    setCopiedCitationVerifyNote(false);
    setBrandMcpVerifyResult(null);
    if (initialValidEnv && !appliedInitialEnvRef.current) {
      appliedInitialEnvRef.current = true;
      setAiPromptTargetEnv(initialValidEnv);
    } else {
      const knownPlatform = activeDomain
        ? detectedPlatformByDomainId[activeDomain.id]
        : undefined;
      setAiPromptTargetEnv(
        knownPlatform
          ? getWebsitePlatformMeta(knownPlatform).recommendedAiEnv
          : activeDomain?.is_shopify
            ? 'shopify_liquid'
            : 'coding_agent'
      );
    }
  }, [activeDomain?.id, activeDomain?.is_shopify, detectedPlatformByDomainId]);

  useEffect(() => {
    if (!activeDomain) return;
    setCoreOffering(activeDomain.brand_truth_sheet.core_offering);
    setPricingSummary(activeDomain.brand_truth_sheet.verified_pricing_summary);
    setShippingSummary(activeDomain.brand_truth_sheet.shipping_or_service_area);
    setExclusionsText(
      activeDomain.brand_truth_sheet.discontinued_or_false_claims_to_flag.join(
        '\n'
      )
    );
    const syncedSchedule = normalizeDomainReportSchedule(
      activeDomain.brand_truth_sheet.report_schedule
    );
    setReportFrequency(syncedSchedule.frequency);
    setReportDayOfWeek(syncedSchedule.day_of_week);
    setReportDayOfMonth(syncedSchedule.day_of_month);
    setWatchdogAlertsEnabled(syncedSchedule.watchdog_alerts_enabled);
    let cancelled = false;
    void computeShopifyCheckoutKey({
      domainId: activeDomain.id,
      trackingPixelToken: activeDomain.tracking_pixel_token,
    }).then((key) => {
      if (!cancelled) setShopifyCheckoutKey(key);
    });
    return () => {
      cancelled = true;
    };
  }, [
    activeDomain?.id,
    activeDomain?.tracking_pixel_token,
    activeDomain?.brand_truth_sheet,
  ]);

  const domainSnapshots = data.snapshots.filter(
    (s) => s.domain_id === activeDomain?.id
  );
  const domainPrompts = data.prompts.filter(
    (p) => p.domain_id === activeDomain?.id
  );
  const domainFixes = data.fixes.filter(
    (f) => f.domain_id === activeDomain?.id
  );
  const onSiteDomainFixes = domainFixes.filter(
    (f) => f.fix_type !== 'citation_outreach_brief'
  );
  const appliedOnSiteFixesCount = onSiteDomainFixes.filter(
    (f) => f.is_applied
  ).length;
  const activeScoreDelta: ScoreDeltaSummary | null = activeDomain
    ? scoreDeltaByDomainId[activeDomain.id] ?? null
    : null;

  function recordDomainScoreDelta(
    domainId: string,
    incoming?: ScoreDeltaSummary
  ) {
    if (!incoming) return;
    setScoreDeltaByDomainId((prev) => {
      const existing = prev[domainId];
      if (
        existing &&
        incoming.visibilityDelta === 0 &&
        existing.previousVisibilityScore !== incoming.currentVisibilityScore
      ) {
        return {
          ...prev,
          [domainId]: {
            previousVisibilityScore: existing.previousVisibilityScore,
            currentVisibilityScore: incoming.currentVisibilityScore,
            visibilityDelta:
              incoming.currentVisibilityScore -
              existing.previousVisibilityScore,
            previousAccuracyScore: existing.previousAccuracyScore,
            currentAccuracyScore: incoming.currentAccuracyScore,
            accuracyDelta:
              incoming.currentAccuracyScore - existing.previousAccuracyScore,
            baselineLabel: existing.baselineLabel,
            ...(incoming.verifiedLiveChecksCount !== undefined
              ? { verifiedLiveChecksCount: incoming.verifiedLiveChecksCount }
              : {}),
          },
        };
      }
      return {
        ...prev,
        [domainId]: incoming,
      };
    });
  }
  const domainAttribution = data.attributionEvents.filter(
    (e) => e.domain_id === activeDomain?.id
  );

  const totalAiRevenueUsd = domainAttribution
    .filter((e) => e.event_type === 'ai_referral_conversion')
    .reduce((acc, e) => acc + (e.conversion_value_usd ?? 0), 0);

  const totalAiVisits = domainAttribution.filter(
    (e) => e.event_type === 'ai_referral_visit'
  ).length;

  const totalBotCrawls = domainAttribution.filter(
    (e) => e.event_type === 'ai_bot_crawl'
  ).length;

  const flaggedSnapshots = domainSnapshots.filter(
    (s) => s.hallucination_detected && (s.hallucination_details?.length ?? 0) > 0
  );

  const [selectedEngineFilter, setSelectedEngineFilter] = useState<
    'all' | 'chatgpt' | 'gemini' | 'perplexity'
  >('all');

  const activeDomainHostname = (() => {
    if (!activeDomain) return '';
    try {
      return new URL(activeDomain.domain_url).hostname
        .replace(/^www\./, '')
        .toLowerCase();
    } catch {
      return '';
    }
  })();

  const engineCitationShare = summarizeEngineCitationShare(
    domainSnapshots,
    activeDomainHostname
  );
  const visibleSnapshots =
    selectedEngineFilter === 'all'
      ? domainSnapshots
      : domainSnapshots.filter((s) => s.ai_engine === selectedEngineFilter);

  const [citationSourceFilter, setCitationSourceFilter] = useState<
    'all' | 'citation_gap' | 'co_cited_or_owned'
  >('all');
  const [selectedCitationSourceHost, setSelectedCitationSourceHost] = useState<
    string | null
  >(null);
  const [copiedCitationUrl, setCopiedCitationUrl] = useState<string | null>(
    null
  );

  const activeCrawlerReadability: CrawlerReadabilityReport | null = activeDomain
    ? crawlerReadabilityByDomainId[activeDomain.id] ?? null
    : null;

  const brandSentimentAndSov = activeDomain
    ? summarizeBrandSentimentAndSov({
        brandName: activeDomain.brand_name,
        snapshots: domainSnapshots,
      })
    : null;

  const commerceReadiness = activeDomain
    ? evaluateCommerceAttributeReadiness({
        domain: activeDomain,
        fixes: domainFixes,
      })
    : null;

  const aiRemediationMasterPrompt = activeDomain
    ? buildAiRemediationMasterPrompt({
        domain: activeDomain,
        fixes: domainFixes,
        snapshots: domainSnapshots,
        crawlerReadability: activeCrawlerReadability,
        targetEnv: aiPromptTargetEnv,
      })
    : null;

  const activeFixVerification =
    lastFixVerification &&
    (!activeDomainHostname ||
      lastFixVerification.hostname.toLowerCase() ===
        activeDomainHostname.toLowerCase())
      ? lastFixVerification
      : null;

  const followUpVerificationBundle =
    activeDomain && activeFixVerification
      ? buildFollowUpVerificationAiPrompt({
          domain: activeDomain,
          verification: activeFixVerification,
          fixes: domainFixes,
          targetEnv: aiPromptTargetEnv,
        })
      : null;

  const suggestedBuyerPrompts =
    activeDomain && brandSentimentAndSov
      ? generateSuggestedBuyerPrompts({
          hostname: activeDomainHostname,
          brandName: activeDomain.brand_name,
          coreOffering: activeDomain.brand_truth_sheet.core_offering,
          pricingSummary:
            activeDomain.brand_truth_sheet.verified_pricing_summary,
          shippingOrServiceArea:
            activeDomain.brand_truth_sheet.shipping_or_service_area,
          isShopify: activeDomain.is_shopify,
          topRivals: brandSentimentAndSov.headToHeadSov
            .filter((r) => !r.isTargetBrand)
            .map((r) => r.entityName),
          existingPrompts: domainPrompts.map((p) => p.prompt_text),
        })
      : [];

  const detectedRivalNames = (brandSentimentAndSov?.headToHeadSov ?? [])
    .filter((r) => !r.isTargetBrand)
    .map((r) => r.entityName);

  const effectiveRivalForStudio =
    customCitationRival.trim() ||
    detectedRivalNames[0] ||
    'Category Alternatives';

  const effectivePromptForStudio =
    customCitationPrompt.trim() ||
    domainPrompts[0]?.prompt_text ||
    suggestedBuyerPrompts[0]?.promptText ||
    '';

  const matchingStudioPromptRow = domainPrompts.find(
    (p) => p.prompt_text === effectivePromptForStudio
  );
  const studioFanouts =
    matchingStudioPromptRow &&
    matchingStudioPromptRow.decompiled_fanout_queries.length > 0
      ? matchingStudioPromptRow.decompiled_fanout_queries
      : domainPrompts.flatMap((p) => p.decompiled_fanout_queries).slice(0, 4);

  const activeCitationPageBundle = activeDomain
    ? buildCitationAnswerPageBundle({
        domain: activeDomain,
        blueprintType: citationBlueprintType,
        rivalName: effectiveRivalForStudio,
        targetPrompt: effectivePromptForStudio,
        fanoutSubQueries: studioFanouts,
        targetEnv: aiPromptTargetEnv,
      })
    : null;

  const activeStudioVerification =
    activeDomain && activeCitationPageBundle && studioPageInspection
      ? evaluatePublishedCitationPage({
          domain: activeDomain,
          bundle: activeCitationPageBundle,
          inspection: studioPageInspection,
          targetEnv: aiPromptTargetEnv,
        })
      : null;

  const rankedCitationSources = activeDomain
    ? rankCitationGapSources({
        targetHostname: activeDomainHostname,
        snapshots: domainSnapshots,
      })
    : [];

  const citationGapCount = rankedCitationSources.filter(
    (s) => s.ownership === 'citation_gap'
  ).length;

  const filteredCitationSources =
    citationSourceFilter === 'all'
      ? rankedCitationSources
      : citationSourceFilter === 'citation_gap'
        ? rankedCitationSources.filter((s) => s.ownership === 'citation_gap')
        : rankedCitationSources.filter((s) => s.ownership !== 'citation_gap');

  const activeOutreachTarget =
    rankedCitationSources.find(
      (s) =>
        s.sourceHost === selectedCitationSourceHost && s.ownership !== 'owned'
    ) ?? null;

  const targetedCitationOutreach =
    activeDomain && activeOutreachTarget && activeOutreachTarget.urls[0]
      ? buildTargetedCitationOutreachDraft({
          brandName: activeDomain.brand_name,
          hostname: activeDomainHostname,
          coreOffering: activeDomain.brand_truth_sheet.core_offering,
          pricingSummary: activeDomain.brand_truth_sheet.verified_pricing_summary,
          shippingOrServiceArea:
            activeDomain.brand_truth_sheet.shipping_or_service_area,
          sourceHost: activeOutreachTarget.sourceHost,
          sourceCategory: activeOutreachTarget.sourceCategory,
          targetUrl: activeOutreachTarget.urls[0],
          enginesCiting: activeOutreachTarget.enginesCiting,
          rivalsFed: activeOutreachTarget.rivalsFed,
        })
      : null;

  function handleExportCitationGapPlaybook() {
    if (!activeDomain) return;
    const playbook = buildCitationGapActionPlaybookMarkdown({
      brandName: activeDomain.brand_name,
      hostname: activeDomainHostname,
      coreOffering: activeDomain.brand_truth_sheet.core_offering,
      pricingSummary: activeDomain.brand_truth_sheet.verified_pricing_summary,
      shippingOrServiceArea:
        activeDomain.brand_truth_sheet.shipping_or_service_area,
      rankedSources: rankedCitationSources,
    });
    const hostSlug =
      activeDomainHostname.replace(/[^a-z0-9.-]/g, '') || 'domain';
    const blob = new Blob([playbook.content], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${hostSlug}-offsite-citation-playbook.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setBannerSuccess(
      `Exported Off-Site Citation Acquisition Playbook as ${hostSlug}-offsite-citation-playbook.md.`
    );
  }

  async function handleCopyCitationSourceUrl(url: string) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedCitationUrl(url);
      setTimeout(() => {
        setCopiedCitationUrl((prev) => (prev === url ? null : prev));
      }, 2200);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  const authHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };

  const handoffHostname = (() => {
    if (props.upgradedPlan) return null;
    const candidate = extractSafeHandoffHostname(props.initialDomainQuery);
    if (!candidate || dismissedHandoffHost === candidate) return null;
    const alreadyInWorkspace = data.domains.some((d) =>
      d.domain_url.toLowerCase().includes(candidate)
    );
    return alreadyInWorkspace ? null : candidate;
  })();

  const isProtectedDemoSeedDomain =
    data.mode === 'mock' &&
    Boolean(
      activeDomain &&
        (activeDomain.id === '11111111-1111-4000-8000-000000000001' ||
          activeDomain.id === '22222222-2222-4000-8000-000000000002')
    );

  async function scanDomainIntoWorkspace(rawDomain: string) {
    const trimmed = rawDomain.trim();
    if (!trimmed) return;
    setAddingDomain(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/domains', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ domain_url: trimmed }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        alreadyExists?: boolean;
        domain?: DomainRow;
        prompts?: TrackedPromptRow[];
        snapshots?: CitationSnapshotRow[];
        fixes?: GeneratedFixRow[];
        crawlerReadability?: CrawlerReadabilityReport;
        detectedPlatform?: WebsitePlatformId;
      };
      if (!res.ok || json.error || !json.domain) {
        setBannerError(json.message ?? 'Could not add domain.');
      } else if (json.alreadyExists) {
        setSelectedDomainId(json.domain.id);
        setNewDomainUrl('');
      } else {
        if (json.crawlerReadability) {
          setCrawlerReadabilityByDomainId((prev) => ({
            ...prev,
            [json.domain!.id]: json.crawlerReadability!,
          }));
        }
        if (json.detectedPlatform) {
          setDetectedPlatformByDomainId((prev) => ({
            ...prev,
            [json.domain!.id]: json.detectedPlatform!,
          }));
        }
        setData((prev) => ({
          ...prev,
          domains: [...prev.domains, json.domain!],
          prompts: [...prev.prompts, ...(json.prompts ?? [])],
          snapshots: [...(json.snapshots ?? []), ...prev.snapshots],
          fixes: [...(json.fixes ?? []), ...prev.fixes],
        }));
        setSelectedDomainId(json.domain.id);
        setNewDomainUrl('');
        setBannerSuccess(
          `Scanned ${json.domain.brand_name} and generated syntax-validated site fixes.`
        );
      }
    } catch {
      setBannerError('Network error while scanning new domain.');
    } finally {
      setAddingDomain(false);
    }
  }

  async function handleAddDomain(e: React.FormEvent) {
    e.preventDefault();
    await scanDomainIntoWorkspace(newDomainUrl);
  }

  async function handleRescanDomain() {
    if (!activeDomain) return;
    setRescanningDomain(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/domains', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ domain_id: activeDomain.id }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        domain?: DomainRow;
        snapshots?: CitationSnapshotRow[];
        fixes?: GeneratedFixRow[];
        scoreDelta?: ScoreDeltaSummary;
        crawlerReadability?: CrawlerReadabilityReport;
        detectedPlatform?: WebsitePlatformId;
      };
      if (!res.ok || json.error || !json.domain) {
        setBannerError(json.message ?? 'Unable to re-scan domain.');
      } else {
        recordDomainScoreDelta(json.domain.id, json.scoreDelta);
        if (json.crawlerReadability) {
          setCrawlerReadabilityByDomainId((prev) => ({
            ...prev,
            [json.domain!.id]: json.crawlerReadability!,
          }));
        }
        if (json.detectedPlatform) {
          setDetectedPlatformByDomainId((prev) => ({
            ...prev,
            [json.domain!.id]: json.detectedPlatform!,
          }));
        }
        setData((prev) => ({
          ...prev,
          domains: prev.domains.map((d) =>
            d.id === json.domain!.id ? json.domain! : d
          ),
          snapshots: [
            ...(json.snapshots ?? []),
            ...prev.snapshots.filter((s) => s.domain_id !== json.domain!.id),
          ],
          fixes: [
            ...(json.fixes ?? []),
            ...prev.fixes.filter((f) => f.domain_id !== json.domain!.id),
          ],
        }));
        const deltaNote =
          json.scoreDelta && json.scoreDelta.visibilityDelta !== 0
            ? ` (${json.scoreDelta.previousVisibilityScore} → ${json.scoreDelta.currentVisibilityScore}, ${json.scoreDelta.visibilityDelta > 0 ? '+' : ''}${json.scoreDelta.visibilityDelta} pts)`
            : '';
        setBannerSuccess(
          `Re-scanned ${json.domain.brand_name}: ${json.domain.visibility_score}/100 visibility${deltaNote}, ${json.domain.accuracy_score}% accuracy.`
        );
      }
    } catch {
      setBannerError('Network error while re-scanning domain.');
    } finally {
      setRescanningDomain(false);
    }
  }

  async function handleDeleteDomain() {
    if (!activeDomain) return;
    const targetId = activeDomain.id;
    const targetBrand = activeDomain.brand_name;
    setDeletingDomain(true);
    setBannerError(null);
    try {
      const res = await fetch(
        `/api/dashboard/domains?id=${encodeURIComponent(targetId)}`,
        {
          method: 'DELETE',
          headers: authHeaders,
        }
      );
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        deleted?: boolean;
      };
      if (!res.ok || json.error || !json.deleted) {
        setBannerError(json.message ?? 'Unable to remove domain.');
      } else {
        const remaining = data.domains.filter((d) => d.id !== targetId);
        setData((prev) => ({
          ...prev,
          domains: prev.domains.filter((d) => d.id !== targetId),
          prompts: prev.prompts.filter((p) => p.domain_id !== targetId),
          snapshots: prev.snapshots.filter((s) => s.domain_id !== targetId),
          fixes: prev.fixes.filter((f) => f.domain_id !== targetId),
          attributionEvents: prev.attributionEvents.filter(
            (e) => e.domain_id !== targetId
          ),
        }));
        setSelectedDomainId(remaining[0]?.id ?? '');
        setBannerSuccess(
          `Removed ${targetBrand} and purged its crawl snapshots from your workspace.`
        );
      }
    } catch {
      setBannerError('Network error while removing domain.');
    } finally {
      setDeletingDomain(false);
    }
  }

  async function handleAddPrompt(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDomain || !newPromptText.trim()) return;
    setAddingPrompt(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/prompts', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          prompt_text: newPromptText.trim(),
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        prompt?: TrackedPromptRow;
        snapshots?: CitationSnapshotRow[];
      };
      if (!res.ok || json.error || !json.prompt) {
        setBannerError(json.message ?? 'Unable to add buyer prompt.');
      } else {
        setData((prev) => ({
          ...prev,
          prompts: [...prev.prompts, json.prompt!],
          snapshots: [...(json.snapshots ?? []), ...prev.snapshots],
        }));
        setNewPromptText('');
        setBannerSuccess(
          `Tracked buyer prompt across ChatGPT, Gemini, and Perplexity (${
            json.snapshots?.length ?? 3
          } snapshots recorded).`
        );
      }
    } catch {
      setBannerError('Network error while scanning buyer prompt.');
    } finally {
      setAddingPrompt(false);
    }
  }

  async function handleTrackSuggestedPrompt(
    promptText: string,
    intentCategory: string
  ) {
    if (!activeDomain) return;
    setScanningSuggestedPrompt(promptText);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/prompts', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          prompt_text: promptText,
          intent_category: intentCategory,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        prompt?: TrackedPromptRow;
        snapshots?: CitationSnapshotRow[];
      };
      if (!res.ok || json.error || !json.prompt) {
        setBannerError(json.message ?? 'Unable to track suggested buyer prompt.');
      } else {
        setData((prev) => ({
          ...prev,
          prompts: [...prev.prompts, json.prompt!],
          snapshots: [...(json.snapshots ?? []), ...prev.snapshots],
        }));
        setBannerSuccess(
          `Tracked "${json.prompt.prompt_text}" across ChatGPT, Gemini, and Perplexity (${
            json.snapshots?.length ?? 3
          } snapshots recorded).`
        );
      }
    } catch {
      setBannerError('Network error while scanning suggested buyer prompt.');
    } finally {
      setScanningSuggestedPrompt(null);
    }
  }

  async function handleRescanPrompt(promptId: string) {
    setRescanningPromptId(promptId);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/prompts', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ prompt_id: promptId }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        prompt?: TrackedPromptRow;
        snapshots?: CitationSnapshotRow[];
      };
      if (!res.ok || json.error || !json.prompt) {
        setBannerError(json.message ?? 'Unable to re-scan buyer prompt.');
      } else {
        setData((prev) => ({
          ...prev,
          prompts: prev.prompts.map((p) =>
            p.id === json.prompt!.id ? json.prompt! : p
          ),
          snapshots: [
            ...(json.snapshots ?? []),
            ...prev.snapshots.filter((s) => s.prompt_id !== json.prompt!.id),
          ],
        }));
        setBannerSuccess(
          `Re-scanned "${json.prompt.prompt_text}" across ChatGPT, Gemini, and Perplexity.`
        );
      }
    } catch {
      setBannerError('Network error while re-scanning buyer prompt.');
    } finally {
      setRescanningPromptId(null);
    }
  }

  async function handleDeletePrompt(promptId: string, promptText: string) {
    setDeletingPromptId(promptId);
    setBannerError(null);
    try {
      const res = await fetch(
        `/api/dashboard/prompts?id=${encodeURIComponent(promptId)}`,
        {
          method: 'DELETE',
          headers: authHeaders,
        }
      );
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        deleted?: boolean;
      };
      if (!res.ok || json.error || !json.deleted) {
        setBannerError(json.message ?? 'Unable to remove tracked prompt.');
      } else {
        setData((prev) => ({
          ...prev,
          prompts: prev.prompts.filter((p) => p.id !== promptId),
          snapshots: prev.snapshots.filter((s) => s.prompt_id !== promptId),
        }));
        setBannerSuccess(
          `Removed "${promptText}" from your tracked prompt quota.`
        );
      }
    } catch {
      setBannerError('Network error while removing tracked prompt.');
    } finally {
      setDeletingPromptId(null);
    }
  }

  function handleExportExecutiveAuditReport() {
    if (!activeDomain) return;
    const artifact = buildExecutiveAuditReportMarkdown({
      domain: activeDomain,
      snapshots: domainSnapshots,
      fixes: domainFixes,
      trackedPrompts: domainPrompts.map((p) => p.prompt_text),
      crawlerReadability: activeCrawlerReadability,
      aiReferralVisits: totalAiVisits,
      aiReferralRevenueUsd: totalAiRevenueUsd,
      aiBotCrawls: totalBotCrawls,
      suggestedPrompts: suggestedBuyerPrompts,
    });
    const hostSlug =
      activeDomainHostname.replace(/[^a-z0-9.-]/g, '') || 'domain';
    const blob = new Blob([artifact.content], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${hostSlug}-ai-search-audit.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setBannerSuccess(
      `Exported Executive AI Search Report as ${hostSlug}-ai-search-audit.md.`
    );
  }

  async function handleSendTestBotPing() {
    if (!activeDomain) return;
    setSendingTestBotPing(true);
    setBannerError(null);
    try {
      const hmacKey =
        shopifyCheckoutKey ||
        (await computeShopifyCheckoutKey({
          domainId: activeDomain.id,
          trackingPixelToken: activeDomain.tracking_pixel_token,
        }));
      const res = await fetch('/api/pixel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: activeDomain.tracking_pixel_token,
          checkout_key: hmacKey,
          event_type: 'ai_bot_crawl',
          source_engine:
            'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)',
          landing_path: '/agents.md',
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        id?: string;
        event_type?: AiAttributionEventRow['event_type'];
        source_engine?: string;
      };
      if (!res.ok || json.error) {
        setBannerError('Unable to record test AI bot crawl ping.');
      } else {
        const createdRow: AiAttributionEventRow = {
          id: json.id ?? crypto.randomUUID(),
          domain_id: activeDomain.id,
          event_type: 'ai_bot_crawl',
          source_engine: json.source_engine ?? 'GPTBot',
          landing_path: '/agents.md',
          conversion_value_usd: null,
          created_at: new Date().toISOString(),
        };
        setData((prev) => ({
          ...prev,
          attributionEvents: [createdRow, ...prev.attributionEvents],
        }));
        setBannerSuccess(
          `Verified live HMAC ingestion: recorded GPTBot crawl on /agents.md for ${activeDomain.brand_name}.`
        );
      }
    } catch {
      setBannerError('Network error sending test AI bot crawl ping.');
    } finally {
      setSendingTestBotPing(false);
    }
  }

  async function handleCopyAiRemediationPrompt() {
    if (!aiRemediationMasterPrompt) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(aiRemediationMasterPrompt.content);
      }
      setCopiedAiFixPrompt(true);
      setTimeout(() => setCopiedAiFixPrompt(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  function handleDownloadAiRemediationPrompt() {
    if (!aiRemediationMasterPrompt) return;
    const hostSlug =
      activeDomainHostname.replace(/[^a-z0-9.-]/g, '') || 'domain';
    const blob = new Blob([aiRemediationMasterPrompt.content], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${hostSlug}-ai-remediation-prompt.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleCopyCitationPageAiPrompt() {
    if (!activeCitationPageBundle) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          activeCitationPageBundle.aiBuildPrompt.content
        );
      }
      setCopiedCitationPagePrompt(true);
      setTimeout(() => setCopiedCitationPagePrompt(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  async function handleCopyCitationPageMarkdown() {
    if (!activeCitationPageBundle) return;
    const combined = `${activeCitationPageBundle.markdownPage.content}\n\n<!-- Page-Specific FAQPage JSON-LD -->\n<script type="application/ld+json">\n${activeCitationPageBundle.faqJsonLd}\n</script>\n`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(combined);
      }
      setCopiedCitationPageMd(true);
      setTimeout(() => setCopiedCitationPageMd(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  function handleDownloadCitationPageMarkdown() {
    if (!activeCitationPageBundle) return;
    const fileSlug =
      activeCitationPageBundle.suggestedPath
        .replace(/^\/+/, '')
        .replace(/[^a-z0-9-]+/gi, '-') || 'citation-answer-page';
    const combined = `${activeCitationPageBundle.markdownPage.content}\n\n<!-- Page-Specific FAQPage JSON-LD -->\n<script type="application/ld+json">\n${activeCitationPageBundle.faqJsonLd}\n</script>\n`;
    const blob = new Blob([combined], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileSlug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function handleVerifyCitationStudioPage() {
    if (!activeDomain || !activeCitationPageBundle) return;
    const targetPath =
      studioCustomVerifyPath.trim() || activeCitationPageBundle.suggestedPath;
    setVerifyingStudioPage(true);
    setBannerError(null);
    setCopiedStudioFollowUpPrompt(false);
    try {
      const res = await fetch('/api/dashboard/inspect-url', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          target_path_or_url: targetPath,
          blueprint_type: citationBlueprintType,
          rival_name: effectiveRivalForStudio,
          target_prompt: effectivePromptForStudio,
          env: aiPromptTargetEnv,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        inspection?: SubPageBotInspectionReport;
      };
      if (!res.ok || json.error || !json.inspection) {
        setBannerError(
          json.message ?? 'Unable to verify published comparison page.'
        );
      } else {
        setStudioPageInspection(json.inspection);
        const passed = json.inspection.checks.filter((c) => c.passed).length;
        setBannerSuccess(
          `Probed ${json.inspection.targetUrl} with GPTBot & PerplexityBot: HTTP ${
            json.inspection.httpStatus ?? 'ERR'
          } (${passed}/${json.inspection.checks.length} AI extraction checks live).`
        );
      }
    } catch {
      setBannerError('Network error while verifying published page.');
    } finally {
      setVerifyingStudioPage(false);
    }
  }

  async function handleCopyStudioFollowUpPrompt() {
    if (!activeStudioVerification) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          activeStudioVerification.followUpPagePrompt.content
        );
      }
      setCopiedStudioFollowUpPrompt(true);
      setTimeout(() => setCopiedStudioFollowUpPrompt(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  async function handleRunWorkspaceSiteScan() {
    if (!activeDomain) return;
    setRunningSiteHealth(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/site-scan', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ domain_id: activeDomain.id }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        report?: SiteHealthScanReport;
      };
      if (!res.ok || json.error || !json.report) {
        setBannerError(
          json.message ?? 'Unable to complete 20-page site health crawl.'
        );
      } else {
        setSiteHealthByDomainId((prev) => ({
          ...prev,
          [activeDomain.id]: json.report!,
        }));
      }
    } catch {
      setBannerError('Network error while running 20-page site health crawl.');
    } finally {
      setRunningSiteHealth(false);
    }
  }

  async function handleInspectSubPage(targetOverride?: string) {
    if (!activeDomain) return;
    const rawTarget = (targetOverride ?? subPageInput).trim();
    if (!rawTarget) return;
    if (targetOverride) {
      setSubPageInput(targetOverride);
    }
    setInspectingSubPage(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/inspect-url', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          target_path_or_url: rawTarget,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        inspection?: SubPageBotInspectionReport;
      };
      if (!res.ok || json.error || !json.inspection) {
        setBannerError(
          json.message ?? 'Unable to inspect sub-page bot extraction.'
        );
      } else {
        setSubPageReport(json.inspection);
        setShowSubPageRawStream(false);
      }
    } catch {
      setBannerError('Network error while inspecting sub-page URL.');
    } finally {
      setInspectingSubPage(false);
    }
  }

  async function handleCopySubPageAiPrompt() {
    if (!subPageReport) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          subPageReport.aiPageOptimizationPrompt.content
        );
      }
      setCopiedSubPagePrompt(true);
      setTimeout(() => setCopiedSubPagePrompt(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  async function handleRunCompetitorXray(targetOverride?: string) {
    if (!activeDomain) return;
    const rawRival = (targetOverride ?? rivalXrayInput).trim();
    if (!rawRival) return;
    if (targetOverride) {
      setRivalXrayInput(targetOverride);
    }
    setRunningRivalXray(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/competitor-xray', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          rival_domain: rawRival,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        xray?: CompetitorTechnicalXrayReport;
      };
      if (!res.ok || json.error || !json.xray) {
        setBannerError(
          json.message ?? 'Unable to benchmark competitor domain.'
        );
      } else {
        setRivalXrayReport(json.xray);
      }
    } catch {
      setBannerError('Network error while running Competitor Technical X-Ray.');
    } finally {
      setRunningRivalXray(false);
    }
  }

  async function handleCopyOvertakePrompt() {
    if (!rivalXrayReport) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          rivalXrayReport.aiOvertakePrompt.content
        );
      }
      setCopiedOvertakePrompt(true);
      setTimeout(() => setCopiedOvertakePrompt(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  async function handleVerifyTruthSheet(e: React.FormEvent) {
    e.preventDefault();
    if (!activeDomain) return;
    setSavingTruth(true);
    setBannerError(null);
    try {
      const updatedTruth = {
        ...activeDomain.brand_truth_sheet,
        is_user_verified: true,
        core_offering: coreOffering,
        verified_pricing_summary: pricingSummary,
        shipping_or_service_area: shippingSummary,
        discontinued_or_false_claims_to_flag: exclusionsText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean),
      };

      const res = await fetch('/api/dashboard/truth-sheet', {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          brand_truth_sheet: updatedTruth,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        domain?: DomainRow;
        fixes?: GeneratedFixRow[];
        scoreDelta?: ScoreDeltaSummary;
      };
      if (!res.ok || json.error || !json.domain) {
        setBannerError(json.message ?? 'Unable to save Brand Truth Sheet.');
      } else {
        recordDomainScoreDelta(json.domain.id, json.scoreDelta);
        setData((prev) => ({
          ...prev,
          domains: prev.domains.map((d) =>
            d.id === json.domain!.id ? json.domain! : d
          ),
          fixes: [
            ...(json.fixes ?? []),
            ...prev.fixes.filter((f) => f.domain_id !== json.domain!.id),
          ],
        }));
        setBannerSuccess(
          `Verified Brand Truth Sheet for ${json.domain.brand_name} and regenerated syntax-validated schema & /agents.md fixes.`
        );
      }
    } catch {
      setBannerError('Network error updating Brand Truth Sheet.');
    } finally {
      setSavingTruth(false);
    }
  }

  async function handleGeneratePitchLink(e: React.FormEvent) {
    e.preventDefault();
    setGeneratingPitch(true);
    setBannerError(null);
    try {
      const payload =
        pitchInputMode === 'batch'
          ? {
              prospect_domains: batchPitchDomains,
              agency_brand_name: agencyName,
              agency_logo_url: agencyLogoUrl,
              agency_primary_color: agencyColor,
              agency_cta_url: agencyCtaUrl,
            }
          : {
              prospect_domain: pitchDomain,
              agency_brand_name: agencyName,
              agency_logo_url: agencyLogoUrl,
              agency_primary_color: agencyColor,
              agency_cta_url: agencyCtaUrl,
            };

      const res = await fetch('/api/dashboard/pitch', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        report?: AgencyPitchReportRow;
        reports?: AgencyPitchReportRow[];
        share_url?: string;
      };
      const minted =
        json.reports && json.reports.length > 0
          ? json.reports
          : json.report
            ? [json.report]
            : [];
      if (!res.ok || json.error || minted.length === 0) {
        setBannerError(json.message ?? 'Unable to generate pitch link.');
      } else {
        setData((prev) => ({
          ...prev,
          pitchReports: [...minted, ...prev.pitchReports],
        }));
        setSelectedPitchSlug(minted[0]!.share_slug);
        setBannerSuccess(
          minted.length > 1
            ? `Minted ${minted.length} white-label /audit/[slug] reports with fact-verified outreach notes. Use Export CSV or Playbook (.md) to download.`
            : `60-Second White-Label Pitch Link & cold outreach note ready: ${json.share_url}`
        );
      }
    } catch {
      setBannerError('Network error generating pitch report.');
    } finally {
      setGeneratingPitch(false);
    }
  }

  async function handleRefreshPitchReport(shareSlug: string) {
    setRefreshingPitchSlug(shareSlug);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/pitch', {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ share_slug: shareSlug }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        report?: AgencyPitchReportRow;
        share_url?: string;
      };
      if (!res.ok || json.error || !json.report) {
        setBannerError(json.message ?? 'Unable to refresh pitch report.');
      } else {
        setData((prev) => ({
          ...prev,
          pitchReports: prev.pitchReports.map((r) =>
            r.share_slug === json.report!.share_slug ? json.report! : r
          ),
        }));
        setSelectedPitchSlug(json.report.share_slug);
        setBannerSuccess(
          `Refreshed /audit/${json.report.share_slug} in-place (${json.report.visibility_score}/100 visibility · link preserved).`
        );
      }
    } catch {
      setBannerError('Network error while refreshing pitch report.');
    } finally {
      setRefreshingPitchSlug(null);
    }
  }

  async function handleCopyPitchShareUrl(shareSlug: string) {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/audit/${shareSlug}`
        : `https://verisource.dev/audit/${shareSlug}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else if (typeof document !== 'undefined') {
        const temp = document.createElement('textarea');
        temp.value = shareUrl;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
      }
      setCopiedPitchSlug(shareSlug);
      setTimeout(() => {
        setCopiedPitchSlug((prev) => (prev === shareSlug ? null : prev));
      }, 2000);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  }

  function handleDownloadPitchClientBrief(report: AgencyPitchReportRow): void {
    if (typeof window === 'undefined') return;
    try {
      const built = buildWhiteLabelExecutiveBriefMarkdown(report);
      const blob = new Blob([built.markdown.content], {
        type: 'text/markdown;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = built.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Ignore restricted download contexts
    }
  }

  async function handleMintMcpKey(e: React.FormEvent) {
    e.preventDefault();
    setMintingKey(true);
    setBannerError(null);
    setCopiedMcpRawKey(false);
    try {
      const res = await fetch('/api/dashboard/mcp-keys', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ label: keyLabel }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        keyRow?: McpApiKeyRow;
        rawKeyOnce?: string;
        sandboxNotice?: string;
      };
      if (!res.ok || json.error || !json.keyRow || !json.rawKeyOnce) {
        setBannerError(json.message ?? 'Unable to mint MCP key.');
      } else {
        setNewlyMintedRawKey(json.rawKeyOnce);
        setMcpTestKeyInput(json.rawKeyOnce);
        setMcpVerifyResult(null);
        setData((prev) => ({
          ...prev,
          mcpApiKeys: [json.keyRow!, ...prev.mcpApiKeys],
        }));
        if (json.sandboxNotice) {
          setBannerSuccess(json.sandboxNotice);
        } else {
          setBannerSuccess(
            `Minted SHA-256 Bearer key (${json.keyRow.key_prefix}••••••••). Copy your secret key below and click "⚡ Test Live /mcp Connection" to verify.`
          );
        }
      }
    } finally {
      setMintingKey(false);
    }
  }

  async function handleVerifyMcpConnection(explicitRawKey?: string) {
    setVerifyingMcpConnection(true);
    setBannerError(null);
    try {
      const candidateKey = (
        explicitRawKey ??
        mcpTestKeyInput ??
        newlyMintedRawKey ??
        ''
      ).trim();
      const res = await fetch('/api/dashboard/mcp-keys/verify', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(candidateKey ? { raw_key: candidateKey } : {}),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        ok?: boolean;
        endpoint?: string;
        endpointReachable?: boolean;
        httpStatus?: number;
        latencyMs?: number;
        paidToolsEligible?: boolean;
        upgradeRequired?: boolean;
        upgradeHref?: string | null;
        creditsUsed?: number;
        creditsLimit?: number;
        creditsRemaining?: number;
        activeKeyCount?: number;
        keyStatus?:
          | 'verified_raw_key'
          | 'verified_workspace_ledger'
          | 'no_active_key'
          | 'invalid_or_revoked_key';
        matchedKeyPrefix?: string | null;
        matchedKeyLabel?: string | null;
        exposedTools?: string[];
        readyForPaidTools?: boolean;
        summaryMessage?: string;
      };
      if (!res.ok || json.error || !json.endpoint || !json.keyStatus) {
        setBannerError(
          json.message ?? 'Unable to verify /mcp connection right now.'
        );
      } else {
        setMcpVerifyResult({
          ok: Boolean(json.ok),
          endpoint: json.endpoint,
          endpointReachable: Boolean(json.endpointReachable),
          httpStatus: json.httpStatus ?? 200,
          latencyMs: json.latencyMs ?? 1,
          paidToolsEligible: Boolean(json.paidToolsEligible),
          upgradeRequired: Boolean(json.upgradeRequired),
          upgradeHref: json.upgradeHref ?? null,
          creditsUsed: json.creditsUsed ?? 0,
          creditsLimit: json.creditsLimit ?? 0,
          creditsRemaining: json.creditsRemaining ?? 0,
          activeKeyCount: json.activeKeyCount ?? 0,
          keyStatus: json.keyStatus,
          matchedKeyPrefix: json.matchedKeyPrefix ?? null,
          matchedKeyLabel: json.matchedKeyLabel ?? null,
          exposedTools: json.exposedTools ?? [],
          readyForPaidTools: Boolean(json.readyForPaidTools),
          summaryMessage: json.summaryMessage ?? '',
        });
      }
    } catch {
      setBannerError('Network error while testing /mcp endpoint.');
    } finally {
      setVerifyingMcpConnection(false);
    }
  }

  async function handleVerifyBrandMcp() {
    if (!activeDomain) return;
    setVerifyingBrandMcp(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/brand-mcp/verify', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ domain_id: activeDomain.id }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        entitled?: boolean;
        upgradeRequired?: boolean;
        upgradeHref?: string | null;
        mcpEndpointUrl?: string;
        webMcpScriptUrl?: string;
        edgeHandshakeOk?: boolean;
        edgeHttpStatus?: number;
        exposedTools?: string[];
        liveSiteEmbed?: {
          hasLinkRelMcp: boolean;
          hasWebMcpScript: boolean;
          verifiedForPublicAgentAccess: boolean;
        };
        summaryMessage?: string;
      };
      if (!res.ok || json.error || !json.mcpEndpointUrl) {
        setBannerError(
          json.message ?? 'Unable to verify Hosted Brand /mcp right now.'
        );
      } else {
        setBrandMcpVerifyResult({
          entitled: Boolean(json.entitled),
          upgradeRequired: Boolean(json.upgradeRequired),
          upgradeHref: json.upgradeHref ?? null,
          mcpEndpointUrl: json.mcpEndpointUrl,
          webMcpScriptUrl: json.webMcpScriptUrl ?? '',
          edgeHandshakeOk: Boolean(json.edgeHandshakeOk),
          edgeHttpStatus: json.edgeHttpStatus ?? 200,
          exposedTools: json.exposedTools ?? [],
          liveSiteEmbed: json.liveSiteEmbed ?? {
            hasLinkRelMcp: false,
            hasWebMcpScript: false,
            verifiedForPublicAgentAccess: false,
          },
          summaryMessage: json.summaryMessage ?? '',
        });
      }
    } catch {
      setBannerError('Network error while probing Hosted Brand /mcp.');
    } finally {
      setVerifyingBrandMcp(false);
    }
  }

  async function handleCopyRawMcpKey() {
    if (!newlyMintedRawKey) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(newlyMintedRawKey);
      }
      setCopiedMcpRawKey(true);
      setTimeout(() => setCopiedMcpRawKey(false), 2600);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleCopyMcpStarterPrompt(promptText: string) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(promptText);
      }
      setCopiedMcpStarterPrompt(true);
      setTimeout(() => setCopiedMcpStarterPrompt(false), 2600);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleActivateSubscriberPartnerLink() {
    setActivatingPartnerLink(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/partner-link', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ slug: partnerSlugInput.trim() }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        partnerSlug?: string;
        payoutEmail?: string;
      };
      if (!res.ok || !json.ok || !json.partnerSlug) {
        setBannerError(
          json.message ?? 'Unable to register workspace partner link.'
        );
      } else {
        setPartnerSlugInput(json.partnerSlug);
        setPartnerActivatedEmail(json.payoutEmail ?? data.profile.email);
        setBannerSuccess(
          `Activated 25% recurring partner code /r/${json.partnerSlug} for ${json.payoutEmail ?? data.profile.email}.`
        );
      }
    } catch {
      setBannerError('Network error while activating partner link.');
    } finally {
      setActivatingPartnerLink(false);
    }
  }

  async function handleCopyPartnerText(
    text: string,
    kind: 'url' | 'note'
  ): Promise<void> {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      if (kind === 'url') {
        setCopiedPartnerUrl(true);
        setTimeout(() => setCopiedPartnerUrl(false), 2400);
      } else {
        setCopiedPartnerShareNote(true);
        setTimeout(() => setCopiedPartnerShareNote(false), 2400);
      }
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleRevokeMcpKey(keyId: string) {
    setRevokingKeyId(keyId);
    setBannerError(null);
    try {
      const res = await fetch(
        `/api/dashboard/mcp-keys?id=${encodeURIComponent(keyId)}`,
        {
          method: 'DELETE',
          headers: authHeaders,
        }
      );
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        revoked?: boolean;
      };
      if (!res.ok || json.error || !json.revoked) {
        setBannerError(json.message ?? 'Unable to revoke MCP key.');
      } else {
        setData((prev) => ({
          ...prev,
          mcpApiKeys: prev.mcpApiKeys.map((k) =>
            k.id === keyId ? { ...k, is_active: false } : k
          ),
        }));
        setBannerSuccess(
          'Revoked MCP Bearer key. Edge calls with that token now return HTTP 401.'
        );
      }
    } catch {
      setBannerError('Network error while revoking MCP key.');
    } finally {
      setRevokingKeyId(null);
    }
  }

  async function handleSendDriftAlert() {
    if (!activeDomain) return;
    setSendingAlert(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/alerts', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ domain_id: activeDomain.id }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        delivered?: boolean;
        mode?: 'live_resend' | 'preview_dry_run';
        recipientEmail?: string;
        subject?: string;
        text?: string;
        qualityScore?: number;
        qualityBreakdown?: QualityRubricBreakdown;
      };
      if (
        !res.ok ||
        json.error ||
        !json.subject ||
        !json.text ||
        json.qualityScore === undefined ||
        !json.qualityBreakdown
      ) {
        setBannerError(
          json.message ?? 'Unable to dispatch hallucination drift alert.'
        );
      } else {
        const mode = json.mode ?? 'preview_dry_run';
        const recipient = json.recipientEmail ?? data.profile.email;
        setLastAlertPreview({
          kind: 'drift',
          subject: json.subject,
          text: json.text,
          qualityScore: json.qualityScore,
          qualityBreakdown: json.qualityBreakdown,
          mode,
          recipientEmail: recipient,
        });
        setBannerSuccess(
          mode === 'live_resend'
            ? `Dispatched hallucination drift alert to ${recipient} via Resend.`
            : `Generated drift-alert preview for ${recipient}. Set RESEND_API_KEY for automated weekly delivery.`
        );
      }
    } catch {
      setBannerError('Network error while dispatching drift alert.');
    } finally {
      setSendingAlert(false);
    }
  }

  async function handleSaveReportSchedule() {
    if (!activeDomain) return;
    setSavingReportSchedule(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/digest', {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          frequency: reportFrequency,
          day_of_week: reportDayOfWeek,
          day_of_month: reportDayOfMonth,
          watchdog_alerts_enabled: watchdogAlertsEnabled,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        schedule?: DomainReportSchedule;
        scheduleLabel?: string;
      };
      if (!res.ok || json.error || !json.schedule) {
        setBannerError(json.message ?? 'Unable to save report schedule.');
      } else {
        setData((prev) => ({
          ...prev,
          domains: prev.domains.map((d) =>
            d.id === activeDomain.id
              ? {
                  ...d,
                  brand_truth_sheet: {
                    ...d.brand_truth_sheet,
                    report_schedule: json.schedule,
                  },
                }
              : d
          ),
        }));
        setBannerSuccess(
          `Saved automated email schedule for ${activeDomain.brand_name}: ${
            json.scheduleLabel ?? formatDomainReportScheduleLabel(json.schedule)
          } · Regression alerts ${
            json.schedule.watchdog_alerts_enabled !== false ? 'on' : 'muted'
          }.`
        );
      }
    } catch {
      setBannerError('Network error while saving report schedule.');
    } finally {
      setSavingReportSchedule(false);
    }
  }

  async function handleSendWeeklyDigest() {
    if (!activeDomain) return;
    setSendingDigest(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/digest', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ domain_id: activeDomain.id }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        delivered?: boolean;
        mode?: 'live_resend' | 'preview_dry_run';
        recipientEmail?: string;
        subject?: string;
        text?: string;
        html?: string;
        isWhiteLabel?: boolean;
        qualityScore?: number;
        qualityBreakdown?: QualityRubricBreakdown;
      };
      if (
        !res.ok ||
        json.error ||
        !json.subject ||
        !json.text ||
        json.qualityScore === undefined ||
        !json.qualityBreakdown
      ) {
        setBannerError(
          json.message ?? 'Unable to generate weekly executive digest.'
        );
      } else {
        const mode = json.mode ?? 'preview_dry_run';
        const recipient = json.recipientEmail ?? data.profile.email;
        setLastAlertPreview({
          kind: 'weekly_digest',
          subject: json.subject,
          text: json.text,
          html: json.html,
          isWhiteLabel: json.isWhiteLabel,
          qualityScore: json.qualityScore,
          qualityBreakdown: json.qualityBreakdown,
          mode,
          recipientEmail: recipient,
        });
        setBannerSuccess(
          mode === 'live_resend'
            ? `Dispatched weekly executive digest to ${recipient} via Resend.`
            : `Generated forward-ready weekly executive digest for ${recipient}.`
        );
      }
    } catch {
      setBannerError('Network error while generating weekly executive digest.');
    } finally {
      setSendingDigest(false);
    }
  }

  function handleDownloadDigestHtml() {
    if (!lastAlertPreview?.html || !activeDomain) return;
    const hostSlug = new URL(activeDomain.domain_url).hostname.replace(
      /[^a-z0-9.-]+/gi,
      '-'
    );
    const blob = new Blob([lastAlertPreview.html], {
      type: 'text/html;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${hostSlug}-weekly-geo-digest.html`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  async function handleVerifyLiveFixes() {
    if (!activeDomain) return;
    setVerifyingFixes(true);
    setBannerError(null);
    setCopiedFollowUpPrompt(false);
    try {
      const res = await fetch('/api/dashboard/verify-fixes', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          env: aiPromptTargetEnv,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        verification?: LiveFixVerificationReport;
        domain?: DomainRow;
        appliedFixIds?: string[];
        scoreDelta?: ScoreDeltaSummary;
      };
      if (!res.ok || json.error || !json.verification || !json.domain) {
        setBannerError(
          json.message ?? 'Unable to verify live fix deployment.'
        );
      } else {
        const appliedIdSet = new Set(json.appliedFixIds ?? []);
        recordDomainScoreDelta(json.domain.id, json.scoreDelta);
        if (json.verification.detectedPlatform) {
          setDetectedPlatformByDomainId((prev) => ({
            ...prev,
            [json.domain!.id]: json.verification!.detectedPlatform!,
          }));
        }
        setLastFixVerification(json.verification);
        setData((prev) => ({
          ...prev,
          domains: prev.domains.map((d) =>
            d.id === json.domain!.id ? json.domain! : d
          ),
          fixes: prev.fixes.map((f) =>
            f.domain_id === json.domain!.id
              ? { ...f, is_applied: appliedIdSet.has(f.id) }
              : f
          ),
        }));
        const liveCheckCount = json.verification.checks.filter(
          (c) => c.live
        ).length;
        const deltaText =
          json.scoreDelta && json.scoreDelta.visibilityDelta !== 0
            ? `${json.scoreDelta.previousVisibilityScore} → ${json.scoreDelta.currentVisibilityScore}/100 (${json.scoreDelta.visibilityDelta > 0 ? '+' : ''}${json.scoreDelta.visibilityDelta} pts)`
            : `${json.domain.visibility_score}/100`;
        setBannerSuccess(
          `Verified ${liveCheckCount}/4 on-site checks live on ${json.verification.hostname} (${appliedIdSet.size} artifact(s) marked live · Visibility ${deltaText}).`
        );
        if (typeof document !== 'undefined') {
          setTimeout(() => {
            document
              .getElementById('vs-live-verification-result')
              ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 60);
        }
      }
    } catch {
      setBannerError('Network error while verifying live fixes.');
    } finally {
      setVerifyingFixes(false);
    }
  }

  async function handleCopyFollowUpVerificationPrompt() {
    if (!followUpVerificationBundle) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          followUpVerificationBundle.prompt.content
        );
      }
      setCopiedFollowUpPrompt(true);
      setTimeout(() => setCopiedFollowUpPrompt(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  function handleJumpToComparisonStudio() {
    setCitationBlueprintType('vs_competitor');
    setExpandedCitationPageStudio(true);
    setActiveTab('tab2_fixes');
    if (typeof document !== 'undefined') {
      setTimeout(() => {
        const studioEl = document.getElementById('vs-citation-page-studio');
        if (studioEl) {
          studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    }
  }

  function handleDownloadFixBundle() {
    if (!activeDomain || domainFixes.length === 0) return;
    const bundleMarkdown = buildImplementationBundleMarkdown({
      domain: activeDomain,
      fixes: domainFixes,
    });
    const hostSlug = new URL(activeDomain.domain_url).hostname.replace(
      /[^a-z0-9.-]+/gi,
      '-'
    );
    const blob = new Blob([bundleMarkdown], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${hostSlug}-verisource-geo-bundle.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  const [pitchEngagementFilter, setPitchEngagementFilter] =
    useState<PitchEngagementFilter>('all');

  const pitchEngagementCounts = summarizePitchEngagementCounts(
    data.pitchReports
  );
  const filteredPitchReports = filterAndRankPitchReports(
    data.pitchReports,
    pitchEngagementFilter
  );

  const [syncingPitchOpens, setSyncingPitchOpens] = useState(false);

  const batchQueuedDomainPreview = React.useMemo(() => {
    if (!batchPitchDomains.trim()) {
      return { count: 0, error: null as string | null };
    }
    try {
      const parsed = extractProspectCsvDomains(batchPitchDomains, 10);
      return { count: parsed.domains.length, error: null as string | null };
    } catch (err) {
      return {
        count: 0,
        error: err instanceof Error ? err.message : 'Invalid domain entry.',
      };
    }
  }, [batchPitchDomains]);

  function handleImportProspectCsvFile(
    e: React.ChangeEvent<HTMLInputElement>
  ): void {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBannerError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const parsed = extractProspectCsvDomains(text, 10);
        if (parsed.domains.length === 0) {
          setBannerError(
            'No valid public domains found in uploaded file. Include a domain/website column or 1 domain per line.'
          );
          return;
        }
        setBatchPitchDomains(parsed.domains.join('\n'));
        setBannerSuccess(
          parsed.truncatedCount > 0
            ? `Imported ${parsed.domains.length} unique domains from ${file.name} (${parsed.truncatedCount} extra row(s) skipped — 10 max per batch).`
            : `Imported ${parsed.domains.length} unique prospect domain(s) from ${file.name}.`
        );
      } catch (err) {
        setBannerError(
          err instanceof Error ? err.message : 'Unable to parse uploaded CSV.'
        );
      }
    };
    reader.readAsText(file);
  }

  async function handleSyncPitchEngagement(): Promise<void> {
    setSyncingPitchOpens(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/pitch', {
        method: 'GET',
        headers: authHeaders,
      });
      const json = (await res.json()) as {
        reports?: AgencyPitchReportRow[];
        message?: string;
      };
      if (!res.ok || !Array.isArray(json.reports)) {
        setBannerError(
          json.message ?? 'Unable to sync live prospect open telemetry.'
        );
        return;
      }
      setData((prev) => ({
        ...prev,
        pitchReports: json.reports!,
      }));
      setBannerSuccess(
        `Synced live open, PDF export, and booking click counts across ${json.reports.length} prospect brief(s).`
      );
    } catch {
      setBannerError('Network error while syncing prospect engagement.');
    } finally {
      setSyncingPitchOpens(false);
    }
  }

  function handleExportOutreachCsv() {
    const exportSource =
      filteredPitchReports.length > 0
        ? filteredPitchReports
        : data.pitchReports;
    if (exportSource.length === 0) return;
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://verisource.dev';
    const csvContent = buildAgencyEngagementBatchCsv(exportSource, origin);
    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download =
      pitchEngagementFilter === 'cta_clicked'
        ? 'verisource-cta-clicked-deals.csv'
        : pitchEngagementFilter === 'opened_hot'
          ? 'verisource-opened-prospects.csv'
          : pitchEngagementFilter === 'awaiting_open'
            ? 'verisource-awaiting-open-followup.csv'
            : 'verisource-agency-engagement-batch.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function handleExportOutreachPlaybook() {
    const exportSource =
      filteredPitchReports.length > 0
        ? filteredPitchReports
        : data.pitchReports;
    if (exportSource.length === 0) return;
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://verisource.dev';
    const playbook = buildBatchOutreachMarkdown(exportSource, origin);
    const blob = new Blob([playbook.content], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download =
      pitchEngagementFilter === 'cta_clicked'
        ? 'verisource-cta-clicked-deals-playbook.md'
        : pitchEngagementFilter === 'opened_hot'
          ? 'verisource-opened-prospects-playbook.md'
          : pitchEngagementFilter === 'awaiting_open'
            ? 'verisource-awaiting-open-playbook.md'
            : 'verisource-outreach-playbook.md';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  const selectedPitchReport: AgencyPitchReportRow | undefined =
    data.pitchReports.find((r) => r.share_slug === selectedPitchSlug) ??
    data.pitchReports[0];

  const [selectedOutreachTouch, setSelectedOutreachTouch] = useState<
    'day0' | 'day3' | 'day7' | 'warm_reply' | 'linkedin_195'
  >('day0');

  const pitchOutreachSequence = selectedPitchReport
    ? buildAgencyColdOutreachSequence(
        selectedPitchReport,
        'https://verisource.dev'
      )
    : null;

  const pitchOutreachArtifact = selectedPitchReport
    ? selectedOutreachTouch === 'warm_reply'
      ? buildWarmEngagementFollowUp(
          selectedPitchReport,
          'https://verisource.dev'
        )
      : selectedOutreachTouch === 'linkedin_195'
        ? buildLinkedinConnectionNote195(
            selectedPitchReport,
            'https://verisource.dev'
          )
        : pitchOutreachSequence
          ? pitchOutreachSequence[selectedOutreachTouch]
          : buildAgencyColdOutreachNote(
              selectedPitchReport,
              'https://verisource.dev'
            )
    : null;

  const [copiedAnalyticsPrompt, setCopiedAnalyticsPrompt] = useState(false);
  const [sendingTrialGuide, setSendingTrialGuide] = useState(false);

  async function handleVerifyLiveTracker() {
    if (!activeDomain) return;
    setVerifyingTracker(true);
    setBannerError(null);
    setCopiedTrackerFollowUpPrompt(false);
    try {
      const res = await fetch('/api/dashboard/verify-tracker', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ domain_id: activeDomain.id }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        report?: {
          hostname: string;
          httpStatus: number | null;
          detectedPlatform: WebsitePlatformId;
          detectedPlatformLabel: string;
          browserPixelLive: boolean;
          foreignTokenMismatch: boolean;
          referralEventsCount: number;
          conversionEventsCount: number;
          botCrawlEventsCount: number;
          overallStatus:
            | 'verified_live'
            | 'telemetry_active_sandbox'
            | 'token_mismatch'
            | 'not_installed_yet'
            | 'unreachable';
          statusHeadline: string;
          cmsTroubleshootingHint: string;
        };
        promptContent?: string;
      };
      if (!res.ok || json.error || !json.report) {
        setBannerError(
          json.message ?? 'Unable to verify live tracker installation.'
        );
      } else {
        setTrackerVerifyResult({
          ...json.report,
          promptContent: json.promptContent ?? '',
        });
        if (typeof document !== 'undefined') {
          setTimeout(() => {
            document
              .getElementById('vs-tracker-verify-result')
              ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 60);
        }
      }
    } catch {
      setBannerError('Network error while checking live tracker installation.');
    } finally {
      setVerifyingTracker(false);
    }
  }

  async function handleCopyTrackerFollowUpPrompt() {
    if (!trackerVerifyResult?.promptContent) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(trackerVerifyResult.promptContent);
      }
      setCopiedTrackerFollowUpPrompt(true);
      setTimeout(() => setCopiedTrackerFollowUpPrompt(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  async function handleVerifyOffSiteCitation(explicitUrl?: string) {
    if (!activeDomain) return;
    const targetUrl = (explicitUrl ?? citationVerifyUrlInput).trim();
    if (!targetUrl) {
      setBannerError(
        'Enter a public third-party article, directory, or community thread URL to verify.'
      );
      return;
    }
    if (explicitUrl) {
      setCitationVerifyUrlInput(targetUrl);
    }
    setVerifyingCitationUrl(targetUrl);
    setBannerError(null);
    setCopiedCitationVerifyNote(false);
    try {
      const res = await fetch('/api/dashboard/verify-citation', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          domain_id: activeDomain.id,
          citation_url: targetUrl,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        report?: {
          citationUrl: string;
          sourceHost: string;
          sourceCategoryLabel: string;
          httpStatus: number | null;
          gptBotStatus: number | null;
          perplexityBotStatus: number | null;
          aiBotsAllowed: boolean;
          brandNameMentioned: boolean;
          domainLinkPresent: boolean;
          linkRelType:
            | 'dofollow'
            | 'nofollow_or_ugc'
            | 'unlinked_text_only'
            | 'none';
          matchedAnchorHref: string | null;
          matchedSnippetExcerpt: string | null;
          overallStatus:
            | 'citation_live_linked'
            | 'mention_live_unlinked'
            | 'not_mentioned_yet'
            | 'bot_blocked_or_unreachable';
          statusHeadline: string;
        };
        noteContent?: string;
      };
      if (!res.ok || json.error || !json.report) {
        setBannerError(
          json.message ?? 'Unable to verify off-site citation URL.'
        );
      } else {
        setCitationVerifyResult({
          ...json.report,
          noteContent: json.noteContent ?? '',
        });
        if (typeof document !== 'undefined') {
          setTimeout(() => {
            document
              .getElementById('vs-citation-verify-result')
              ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 60);
        }
      }
    } catch {
      setBannerError('Network error while checking off-site citation URL.');
    } finally {
      setVerifyingCitationUrl(null);
    }
  }

  async function handleCopyCitationVerifyNote() {
    if (!citationVerifyResult?.noteContent) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(citationVerifyResult.noteContent);
      }
      setCopiedCitationVerifyNote(true);
      setTimeout(() => setCopiedCitationVerifyNote(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  async function handleSendTrialQuickstartEmail() {
    setSendingTrialGuide(true);
    setBannerError(null);
    try {
      const res = await fetch('/api/dashboard/trial-nudge', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          ...(activeDomain ? { domain_id: activeDomain.id } : {}),
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        message?: string;
        delivered?: boolean;
        mode?: 'live_resend' | 'preview_dry_run';
        recipientEmail?: string;
        subject?: string;
      };
      if (!res.ok || json.error) {
        setBannerError(
          json.message ?? 'Unable to email your Step-by-Step AI Prompt link.'
        );
      } else {
        const targetEmail = json.recipientEmail ?? data.profile.email;
        setBannerSuccess(
          json.mode === 'live_resend'
            ? `Sent your 3-step AI Fix Prompt guide & direct Step 02 link to ${targetEmail}.`
            : `Prepared your 3-step AI Fix Prompt quickstart guide for ${targetEmail} (${json.subject}).`
        );
      }
    } catch {
      setBannerError('Network error sending quickstart guide email.');
    } finally {
      setSendingTrialGuide(false);
    }
  }

  const estimatedLiveJsonLdCount =
    (domainFixes.some((f) => f.fix_type === 'json_ld_schema' && f.is_applied)
      ? 1
      : 0) +
    (domainFixes.some((f) => f.fix_type === 'fanout_faq_block' && f.is_applied)
      ? 1
      : 0);

  const activePlainDiagnosis = activeDomain
    ? buildPlainEnglishSiteDiagnosis({
        brandName: activeDomain.brand_name,
        hostname: activeDomainHostname,
        visibilityScore: activeDomain.visibility_score,
        accuracyScore: activeDomain.accuracy_score,
        robotsAiBotStatus: activeDomain.robots_ai_bot_status,
        llmsTxtStatus: activeDomain.llms_txt_status,
        agentsMdStatus: activeDomain.agents_md_status,
        jsonLdCount: estimatedLiveJsonLdCount,
        isShopify: activeDomain.is_shopify,
        shopifyMcpStatus: activeDomain.shopify_mcp_status,
        crawlerReadability: activeCrawlerReadability,
        hallucinationCount: flaggedSnapshots.length,
        isTruthVerified: activeDomain.brand_truth_sheet.is_user_verified,
        brandMentionedInSample:
          domainSnapshots.length > 0
            ? domainSnapshots.some((s) => s.brand_mentioned)
            : true,
        topRivals: detectedRivalNames,
      })
    : null;

  const pixelSnippet = activeDomain
    ? buildAiAttributionSnippet({
        trackingPixelToken: activeDomain.tracking_pixel_token,
        ingestionUrl: 'https://verisource.dev/api/pixel',
      })
    : '';

  const shopifyCheckoutPixel =
    activeDomain?.is_shopify && shopifyCheckoutKey
      ? buildShopifyCustomerEventsPixel({
          trackingPixelToken: activeDomain.tracking_pixel_token,
          checkoutKey: shopifyCheckoutKey,
          ingestionUrl: 'https://verisource.dev/api/pixel',
        })
      : '';

  const edgeCrawlerSnippet = activeDomain
    ? buildEdgeBotCrawlerSnippet({
        trackingPixelToken: activeDomain.tracking_pixel_token,
        checkoutKey: shopifyCheckoutKey || 'pending_hmac_key',
        ingestionUrl: 'https://verisource.dev/api/pixel',
      })
    : '';

  const analyticsInstallAiPrompt =
    activeDomain && pixelSnippet
      ? buildAnalyticsInstallAiPrompt({
          brandName: activeDomain.brand_name,
          hostname: activeDomainHostname,
          isShopify: activeDomain.is_shopify,
          browserPixelSnippet: pixelSnippet,
          shopifyCheckoutPixel: shopifyCheckoutPixel || undefined,
          edgeCrawlerSnippet: edgeCrawlerSnippet || undefined,
        })
      : null;

  async function handleCopyAnalyticsInstallPrompt() {
    if (!analyticsInstallAiPrompt) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(analyticsInstallAiPrompt.content);
      }
      setCopiedAnalyticsPrompt(true);
      setTimeout(() => setCopiedAnalyticsPrompt(false), 2600);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  function handlePlainDiagnosisAction(target: PlainDiagnosisActionTarget) {
    if (target === 'confirm_truth_step1') {
      if (typeof document !== 'undefined') {
        const el = document.getElementById('vs-brand-truth-form');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      return;
    }
    if (target === 'copy_ai_fix_prompt_step2') {
      setActiveTab('tab2_fixes');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    if (target === 'build_vs_page_step2') {
      handleJumpToComparisonStudio();
      return;
    }
    if (target === 'offsite_citations_step3') {
      setActiveTab('tab3_offsite');
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  const activeMcpKeyRow = data.mcpApiKeys.find((k) => k.is_active) ?? null;
  const hasPaidMcpEntitlement =
    data.profile.plan_tier === 'pro_99' ||
    data.profile.plan_tier === 'agency_249';
  const mcpCreditsLimit = Math.max(0, data.profile.mcp_calls_limit ?? 0);
  const mcpCreditsUsed = Math.max(
    0,
    data.profile.mcp_calls_used_this_month ?? 0
  );
  const mcpCreditsRemaining = Math.max(0, mcpCreditsLimit - mcpCreditsUsed);

  const activeMcpSetup = buildMcpClientSetupBundle({
    clientId: selectedMcpClient,
    rawBearerKey: newlyMintedRawKey || mcpTestKeyInput.trim() || null,
    activeKeyPrefix: activeMcpKeyRow?.key_prefix ?? null,
    targetDomain: activeDomainHostname || 'yourcompany.com',
  });

  const gateDomainParam =
    extractSafeHandoffHostname(gatePreviewDomain) ??
    extractSafeHandoffHostname(props.initialDomainQuery) ??
    extractSafeHandoffHostname(data.domains[0]?.domain_url) ??
    (data.mode === 'plan_activation_required'
      ? extractCorporateDomainFromEmail(data.profile.email)
      : null);
  const buildGateCheckoutHref = (
    plan: 'tripwire_19' | 'starter_49' | 'pro_99' | 'agency_249',
    cycle: 'one_time' | 'monthly'
  ): string => {
    const qs = new URLSearchParams({ plan, cycle });
    if (gateDomainParam) qs.set('domain', gateDomainParam);
    if (gatePreviewResult) qs.set('env', gatePromptEnv);
    if (accessToken) qs.set('access_token', accessToken);
    return `/api/checkout?${qs.toString()}`;
  };

  async function runGateDomainScan(rawTarget: string) {
    const cleaned = rawTarget.trim();
    if (!cleaned) {
      setGatePreviewError('Enter your website domain (e.g. yourcompany.com).');
      return;
    }
    setGatePreviewLoading(true);
    setGatePreviewError(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }
      const res = await fetch('/api/grader', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          domain: cleaned,
          source: 'dashboard_prescan',
        }),
      });
      const json = (await res.json()) as ReadinessScanSummary & {
        error?: string;
        message?: string;
      };
      if (!res.ok || json.error || !json.hostname) {
        setGatePreviewError(json.message ?? 'Unable to scan that domain.');
      } else {
        const meta = getWebsitePlatformMeta(
          json.detectedPlatform ?? (json.isShopify ? 'shopify' : 'nextjs_custom')
        );
        setGatePromptEnv(meta.recommendedAiEnv);
        setGatePreviewDomain(json.hostname);
        setGatePreviewResult(json);
      }
    } catch {
      setGatePreviewError('Network error while checking your domain.');
    } finally {
      setGatePreviewLoading(false);
    }
  }

  async function handleRunGatePreviewScan(e: React.FormEvent) {
    e.preventDefault();
    await runGateDomainScan(gatePreviewDomain);
  }

  useEffect(() => {
    if (data.mode !== 'plan_activation_required') return;
    if (gateAutoScannedRef.current) return;
    const autoTarget =
      extractSafeHandoffHostname(props.initialDomainQuery) ??
      extractSafeHandoffHostname(data.domains[0]?.domain_url) ??
      extractCorporateDomainFromEmail(data.profile.email);
    if (!autoTarget) return;
    gateAutoScannedRef.current = true;
    void runGateDomainScan(autoTarget);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.mode, data.profile.email, data.domains, props.initialDomainQuery]);

  if (
    data.mode === 'unauthenticated_locked' ||
    data.mode === 'plan_activation_required'
  ) {
    const isPlanActivation = data.mode === 'plan_activation_required';
    const gateEligibleForTrial =
      !data.profile.stripe_customer_id &&
      !data.profile.stripe_subscription_id &&
      !data.profile.tripwire_paid_at;
    const gateEligibleFor19Credit = Boolean(
      data.profile.tripwire_paid_at &&
        Date.now() - Date.parse(data.profile.tripwire_paid_at) <=
          14 * 86400 * 1000
    );
    return (
      <div
        className="vs-container"
        style={{ paddingTop: '44px', paddingBottom: '72px', maxWidth: '1040px' }}
      >
        {props.upgradedPlan ? (
          <div
            style={{
              padding: '12px 16px',
              marginBottom: '20px',
              borderRadius: '6px',
              background: 'var(--vs-pass-bg)',
              border: '1px solid var(--vs-pass-border)',
              color: 'var(--vs-pass-fg)',
              fontSize: '13px',
            }}
          >
            <strong>
              {props.trialActive
                ? `7-day free trial confirmed (${props.upgradedPlan.toUpperCase()} · $0.00 charged today).`
                : `Stripe checkout confirmed (${props.upgradedPlan.toUpperCase()}).`}
            </strong>{' '}
            Sign in below with the email you used at checkout to open your
            private Console and generated code fixes.
          </div>
        ) : null}

        <div style={{ marginBottom: '26px' }}>
          <div className="vs-eyebrow" style={{ marginBottom: '8px' }}>
            PRIVATE SUBSCRIBER CONSOLE · WORKSPACE ACCESS REQUIRED
          </div>
          <h1
            style={{
              margin: '0 0 10px 0',
              fontSize: 'clamp(26px, 3.6vw, 36px)',
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
            }}
          >
            {isPlanActivation
              ? 'Activate a plan to provision your private AI Search Console.'
              : 'Sign in to your private AI Search Console.'}
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: '15px',
              color: 'var(--vs-ink-secondary)',
              maxWidth: '720px',
              lineHeight: 1.6,
            }}
          >
            Every subscriber gets an isolated 3-tab workspace to add their own
            domains, monitor ChatGPT, Gemini, and Perplexity answers, ship{' '}
            <code className="vs-mono">JSON-LD</code> +{' '}
            <code className="vs-mono">/agents.md</code> +{' '}
            <code className="vs-mono">/llms.txt</code> fixes, and log real AI
            crawler hits. Want to test a domain for free first?{' '}
            <Link
              href="/#audit"
              style={{
                color: 'var(--vs-ink)',
                fontWeight: 600,
                textDecoration: 'underline',
              }}
            >
              Run a free limited site audit on the homepage →
            </Link>
          </p>
        </div>

        <div className="vs-grid-2" style={{ alignItems: 'start' }}>
          {/* Left Column: Sign-In Card or Signed-In Account Card */}
          <div className="vs-bezel">
            <div className="vs-card" style={{ padding: '26px' }}>
            {isPlanActivation ? (
              <div id="vs-free-account-prescan">
                <div className="vs-eyebrow" style={{ marginBottom: '6px' }}>
                  AUTHENTICATED ACCOUNT · READY TO ACTIVATE
                </div>
                <h2 style={{ margin: '0 0 8px 0', fontSize: '19px' }}>
                  Signed in as{' '}
                  <span className="vs-mono">
                    {data.profile.email || authEmail || 'verified user'}
                  </span>
                </h2>
                <p
                  style={{
                    margin: '0 0 16px 0',
                    fontSize: '13.5px',
                    color: 'var(--vs-ink-secondary)',
                    lineHeight: 1.55,
                  }}
                >
                  Enter your website below to preview your live AI Search
                  Readiness score—then choose the{' '}
                  <strong>$19 One-Time Audit Pass</strong> or a{' '}
                  <strong>$0 Today 7-Day Free Trial</strong> on the right to
                  provision your 1-Click Fix Prompt immediately.
                </p>

                <form
                  onSubmit={(e) => void handleRunGatePreviewScan(e)}
                  style={{
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                    marginBottom: '14px',
                  }}
                >
                  <input
                    type="text"
                    value={gatePreviewDomain}
                    onChange={(e) => setGatePreviewDomain(e.target.value)}
                    placeholder="yourcompany.com"
                    className="vs-input vs-mono"
                    style={{ flex: 1, minWidth: '180px' }}
                  />
                  <button
                    type="submit"
                    disabled={gatePreviewLoading}
                    className="vs-btn"
                  >
                    {gatePreviewLoading ? 'Scanning...' : 'Preview My Site →'}
                  </button>
                </form>

                {gatePreviewError ? (
                  <div
                    style={{
                      padding: '8px 11px',
                      marginBottom: '12px',
                      borderRadius: '6px',
                      border: '1px solid var(--vs-crit-border)',
                      background: 'var(--vs-crit-bg)',
                      color: 'var(--vs-crit-fg)',
                      fontSize: '12.5px',
                    }}
                  >
                    {gatePreviewError}
                  </div>
                ) : null}

                {gatePreviewResult ? (() => {
                  const gateDiag = buildPlainEnglishSiteDiagnosis({
                    brandName: gatePreviewResult.brandName,
                    hostname: gatePreviewResult.hostname,
                    visibilityScore: gatePreviewResult.visibilityScore,
                    accuracyScore: gatePreviewResult.accuracyScore,
                    robotsAiBotStatus: gatePreviewResult.robotsAiBotStatus,
                    llmsTxtStatus: gatePreviewResult.llmsTxtStatus,
                    agentsMdStatus: gatePreviewResult.agentsMdStatus,
                    jsonLdCount: gatePreviewResult.jsonLdCount,
                    isShopify: gatePreviewResult.isShopify,
                    shopifyMcpStatus: gatePreviewResult.shopifyMcpStatus,
                    crawlerReadability: gatePreviewResult.crawlerReadability,
                    hallucinationCount: gatePreviewResult.samplePromptResult
                      .hallucinationDetected
                      ? 1
                      : 0,
                    brandMentionedInSample:
                      gatePreviewResult.samplePromptResult.brandMentioned,
                    topRivals:
                      gatePreviewResult.samplePromptResult.competitorsMentioned,
                  });
                  const gateTeaser = buildPublicAiPromptTeaser({
                    brandName: gatePreviewResult.brandName,
                    hostname: gatePreviewResult.hostname,
                    targetEnv: gatePromptEnv,
                    robotsAiBotStatus: gatePreviewResult.robotsAiBotStatus,
                    llmsTxtStatus: gatePreviewResult.llmsTxtStatus,
                    agentsMdStatus: gatePreviewResult.agentsMdStatus,
                    jsonLdCount: gatePreviewResult.jsonLdCount,
                    isShopify: gatePreviewResult.isShopify,
                    hallucinationDetected:
                      gatePreviewResult.samplePromptResult.hallucinationDetected,
                  });
                  const botsOpen =
                    gatePreviewResult.robotsAiBotStatus.GPTBot &&
                    gatePreviewResult.robotsAiBotStatus.PerplexityBot &&
                    !gatePreviewResult.robotsAiBotStatus.waf_blocked;
                  const pillarsPassed = Array.isArray(
                    gatePreviewResult.jsonLdReadiness?.missingAiGraphPillars
                  )
                    ? Math.max(
                        0,
                        3 -
                          gatePreviewResult.jsonLdReadiness.missingAiGraphPillars
                            .length
                      )
                    : gatePreviewResult.jsonLdCount > 0
                      ? 1
                      : 0;

                  return (
                    <div
                      style={{
                        padding: '14px',
                        marginBottom: '16px',
                        borderRadius: '8px',
                        border: '1px solid var(--vs-border-strong)',
                        background: 'var(--vs-surface-subtle)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginBottom: '8px',
                        }}
                      >
                        <div>
                          <div
                            className="vs-eyebrow"
                            style={{ marginBottom: '2px' }}
                          >
                            STEP 01 LIVE WORKSPACE PREVIEW
                          </div>
                          <strong style={{ fontSize: '14px' }}>
                            {gatePreviewResult.brandName} (
                            <span className="vs-mono">
                              {gatePreviewResult.hostname}
                            </span>
                            )
                          </strong>
                        </div>
                        <StatusBadge
                          tone={
                            gatePreviewResult.visibilityScore >= 65
                              ? 'pass'
                              : 'warn'
                          }
                        >
                          {`${gatePreviewResult.visibilityScore} / 100`}
                        </StatusBadge>
                      </div>

                      <p
                        style={{
                          margin: '0 0 10px 0',
                          fontSize: '12.5px',
                          lineHeight: 1.5,
                          color: 'var(--vs-ink)',
                          fontWeight: 500,
                        }}
                      >
                        {gateDiag.headline}
                      </p>

                      <div
                        className="vs-mono"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                          gap: '6px 10px',
                          padding: '9px 10px',
                          marginBottom: '10px',
                          borderRadius: '6px',
                          border: '1px solid var(--vs-border)',
                          background: 'var(--vs-surface)',
                          fontSize: '11px',
                          color: 'var(--vs-ink-secondary)',
                        }}
                      >
                        <div>
                          Stack:{' '}
                          <strong>
                            {gatePreviewResult.detectedPlatformLabel ?? 'Web'}
                          </strong>
                        </div>
                        <div>
                          AI Bots:{' '}
                          <strong
                            style={{
                              color: botsOpen
                                ? 'var(--vs-pass-fg)'
                                : 'var(--vs-crit-fg)',
                            }}
                          >
                            {botsOpen ? '200 OK' : 'RESTRICTED'}
                          </strong>
                        </div>
                        <div>
                          3-Pillar JSON-LD: <strong>{pillarsPassed}/3</strong> (
                          {gatePreviewResult.jsonLdCount} block
                          {gatePreviewResult.jsonLdCount === 1 ? '' : 's'})
                        </div>
                        <div>
                          /llms.txt:{' '}
                          <strong>{gatePreviewResult.llmsTxtStatus}</strong> ·
                          /agents.md:{' '}
                          <strong>{gatePreviewResult.agentsMdStatus}</strong>
                        </div>
                      </div>

                      <div
                        style={{
                          padding: '9px 11px',
                          marginBottom: '10px',
                          borderRadius: '6px',
                          border: '1px solid var(--vs-border)',
                          background: 'var(--vs-surface)',
                          fontSize: '12px',
                          lineHeight: 1.5,
                        }}
                      >
                        <div
                          className="vs-mono"
                          style={{
                            fontSize: '10.5px',
                            color: 'var(--vs-ink-muted)',
                            marginBottom: '3px',
                          }}
                        >
                          SAMPLE BUYER PROMPT CHECK ·{' '}
                          {gatePreviewResult.samplePromptResult.aiEngine.toUpperCase()}
                        </div>
                        <div style={{ fontWeight: 600, marginBottom: '4px' }}>
                          &ldquo;{gatePreviewResult.samplePromptResult.promptText}&rdquo;
                        </div>
                        <div style={{ color: 'var(--vs-ink-secondary)' }}>
                          {gatePreviewResult.samplePromptResult.brandMentioned
                            ? `${gatePreviewResult.brandName} mentioned`
                            : `${gatePreviewResult.brandName} omitted from primary citation list`}
                          {gatePreviewResult.samplePromptResult
                            .competitorsMentioned.length > 0
                            ? ` · Rivals cited: ${gatePreviewResult.samplePromptResult.competitorsMentioned
                                .slice(0, 3)
                                .join(', ')}`
                            : ''}
                        </div>
                      </div>

                      <div
                        style={{
                          borderRadius: '6px',
                          overflow: 'hidden',
                          border: '1px solid var(--vs-border-strong)',
                          background: 'var(--vs-terminal)',
                          marginBottom: '10px',
                        }}
                      >
                        <div
                          className="vs-mono"
                          style={{
                            padding: '6px 10px',
                            fontSize: '10.5px',
                            color: '#D4A853',
                            borderBottom: '1px solid rgba(255,255,255,0.08)',
                          }}
                        >
                          STEP 02 · TAILORED 1-CLICK AI FIX PROMPT PREVIEW
                        </div>
                        <pre
                          className="vs-code-block"
                          style={{
                            borderRadius: 0,
                            padding: '9px 10px 6px 10px',
                            fontSize: '11px',
                            whiteSpace: 'pre-wrap',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          <code>{gateTeaser.visibleHeaderText}</code>
                        </pre>
                        <div
                          className="vs-mono"
                          style={{
                            padding: '0 10px 9px 10px',
                            fontSize: '10.5px',
                            lineHeight: 1.5,
                            color: '#A3A8B4',
                          }}
                        >
                          {gateTeaser.redactedPayloadLines
                            .slice(0, 2)
                            .map((line, idx) => (
                              <div key={idx} className="vs-blur-token">
                                {line}
                              </div>
                            ))}
                        </div>
                      </div>

                      {(() => {
                        const starterGraph = {
                          '@context': 'https://schema.org',
                          '@graph': [
                            {
                              '@type': 'Organization',
                              name: gatePreviewResult.brandName,
                              url: `https://${gatePreviewResult.hostname}`,
                            },
                            {
                              '@type': 'WebSite',
                              name: gatePreviewResult.brandName,
                              url: `https://${gatePreviewResult.hostname}`,
                            },
                          ],
                        };
                        const starterSnippet = `<script type="application/ld+json">\n${JSON.stringify(
                          starterGraph,
                          null,
                          2
                        ).replace(/</g, '\\u003c')}\n</script>`;
                        return (
                          <details
                            className="vs-disclosure"
                            style={{
                              marginBottom: '10px',
                              background: 'var(--vs-surface)',
                            }}
                          >
                            <summary className="vs-disclosure-summary">
                              <div>
                                <strong style={{ fontSize: '12.5px', display: 'block' }}>
                                  Free Starter Fix: Copy Your Validated Organization + WebSite JSON-LD
                                </strong>
                                <span
                                  style={{
                                    fontSize: '11.5px',
                                    color: 'var(--vs-ink-secondary)',
                                  }}
                                >
                                  Paste into your site &lt;head&gt;. Upgrade for FAQPage, Offer pricing, /llms.txt, and /agents.md.
                                </span>
                              </div>
                              <span className="vs-disclosure-pill">Free Fix</span>
                            </summary>
                            <div className="vs-disclosure-body">
                              <pre
                                className="vs-code-block"
                                style={{
                                  padding: '10px 12px',
                                  fontSize: '11px',
                                  whiteSpace: 'pre-wrap',
                                  overflowWrap: 'anywhere',
                                  marginBottom: '8px',
                                }}
                              >
                                <code>{starterSnippet}</code>
                              </pre>
                              <button
                                type="button"
                                className="vs-btn vs-btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '11.5px' }}
                                onClick={() => {
                                  if (
                                    typeof navigator !== 'undefined' &&
                                    navigator.clipboard?.writeText
                                  ) {
                                    void navigator.clipboard.writeText(
                                      starterSnippet
                                    );
                                  }
                                  setCopiedGateStarterJsonLd(true);
                                  setTimeout(
                                    () => setCopiedGateStarterJsonLd(false),
                                    2200
                                  );
                                }}
                              >
                                {copiedGateStarterJsonLd
                                  ? '✓ Starter JSON-LD Copied'
                                  : 'Copy Free Starter JSON-LD'}
                              </button>
                            </div>
                          </details>
                        );
                      })()}

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '12px',
                            color: 'var(--vs-accent)',
                            fontWeight: 600,
                          }}
                        >
                          ✓ Pre-linked to your activation buttons on the right →
                        </span>
                        <a
                          href={buildGateCheckoutHref('tripwire_19', 'one_time')}
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '6px 11px', fontSize: '12px' }}
                        >
                          Activate $19 Pass (Full Fix Prompt) →
                        </a>
                      </div>
                    </div>
                  );
                })() : null}

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <Link href="/#audit" className="vs-btn vs-btn-secondary">
                    Run Full Homepage Audit
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="vs-btn vs-btn-secondary"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    flexWrap: 'wrap',
                    marginBottom: '12px',
                  }}
                >
                  <div>
                    <div className="vs-eyebrow" style={{ marginBottom: '3px' }}>
                      SUBSCRIBER SIGN-IN
                    </div>
                    <strong style={{ fontSize: '17px' }}>
                      Open Your Workspace
                    </strong>
                  </div>

                  <div
                    role="group"
                    aria-label="Console sign-in method"
                    className="vs-pill-group"
                  >
                    <button
                      type="button"
                      className="vs-pill-btn vs-pill-btn-sm"
                      data-active={
                        gateAuthMethod === 'magic_link' ? 'true' : 'false'
                      }
                      onClick={() => {
                        setGateAuthMethod('magic_link');
                        setGateError(null);
                      }}
                    >
                      1-Click Link
                    </button>
                    <button
                      type="button"
                      className="vs-pill-btn vs-pill-btn-sm"
                      data-active={
                        gateAuthMethod === 'password' ? 'true' : 'false'
                      }
                      onClick={() => {
                        setGateAuthMethod('password');
                        setGateError(null);
                      }}
                    >
                      Password
                    </button>
                  </div>
                </div>

                {gateSent ? (
                  <div
                    style={{
                      padding: '14px',
                      background: 'var(--vs-pass-bg)',
                      border: '1px solid var(--vs-pass-border)',
                      color: 'var(--vs-pass-fg)',
                      borderRadius: '6px',
                      fontSize: '13.5px',
                    }}
                  >
                    <strong>Sign-in link dispatched to {gateEmail}.</strong>{' '}
                    Click the verification link in your inbox to enter your
                    private Console.
                  </div>
                ) : (
                  <form onSubmit={handleGateSignIn}>
                    <label
                      htmlFor="vs-gate-email"
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 600,
                        marginBottom: '6px',
                      }}
                    >
                      Subscriber / Checkout Email
                    </label>
                    <input
                      id="vs-gate-email"
                      type="email"
                      required
                      placeholder="founder@yourcompany.com"
                      value={gateEmail}
                      onChange={(e) => setGateEmail(e.target.value)}
                      className="vs-input"
                      style={{
                        marginBottom: '12px',
                        fontFamily: 'var(--vs-sans)',
                      }}
                    />

                    {gateAuthMethod === 'password' ? (
                      <>
                        <label
                          htmlFor="vs-gate-password"
                          style={{
                            display: 'block',
                            fontSize: '12px',
                            fontWeight: 600,
                            marginBottom: '6px',
                          }}
                        >
                          Password
                        </label>
                        <input
                          id="vs-gate-password"
                          type="password"
                          required
                          placeholder="••••••••••••"
                          value={gatePassword}
                          onChange={(e) => setGatePassword(e.target.value)}
                          className="vs-input"
                          style={{
                            marginBottom: '12px',
                            fontFamily: 'var(--vs-sans)',
                          }}
                        />
                      </>
                    ) : null}

                    {gateError ? (
                      <div
                        style={{
                          padding: '9px 11px',
                          marginBottom: '12px',
                          borderRadius: '5px',
                          background: 'var(--vs-crit-bg)',
                          border: '1px solid var(--vs-crit-border)',
                          color: 'var(--vs-crit-fg)',
                          fontSize: '12.5px',
                        }}
                      >
                        {gateError}
                      </div>
                    ) : null}

                    <button
                      type="submit"
                      disabled={gateLoading}
                      className="vs-btn"
                      style={{ width: '100%' }}
                    >
                      {gateLoading
                        ? 'Authenticating...'
                        : gateAuthMethod === 'password'
                          ? 'Sign In to Private Console →'
                          : 'Send 1-Click Console Link →'}
                    </button>
                  </form>
                )}

                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '14px',
                    borderTop: '1px solid var(--vs-border)',
                    fontSize: '12.5px',
                    color: 'var(--vs-ink-muted)',
                    lineHeight: 1.5,
                  }}
                >
                  What is inside your Console: Prompt Discovery, Mention vs.
                  Citation Rate split, Brand Sentiment &amp; Rival Share of
                  Voice, syntax-validated <code className="vs-mono">JSON-LD</code> +{' '}
                  <code className="vs-mono">/agents.md</code> +{' '}
                  <code className="vs-mono">/llms.txt</code> bundles, Dual
                  Attribution, and Streamable HTTP{' '}
                  <code className="vs-mono">/mcp</code> keys.
                </div>
              </div>
            )}
            </div>
          </div>

          {/* Right Column: Plan Activation Cards */}
          <div className="vs-bezel">
            <div className="vs-card" style={{ padding: '26px' }}>
            <div className="vs-eyebrow" style={{ marginBottom: '6px' }}>
              NEW TO VERISOURCE?
            </div>
            <h2 style={{ margin: '0 0 6px 0', fontSize: '18px' }}>
              Activate Your Private Console
              {gateDomainParam ? (
                <>
                  {' '}
                  for <span className="vs-mono">{gateDomainParam}</span>
                </>
              ) : null}
            </h2>
            <p
              style={{
                margin: '0 0 16px 0',
                fontSize: '13px',
                color: 'var(--vs-ink-secondary)',
                lineHeight: 1.5,
              }}
            >
              {gateEligibleForTrial
                ? 'Start a 7-day free trial on Starter or Pro ($0.00 due today · cancel in 1 click before Day 7), or pick the $19 one-time Audit Pass with zero recurring billing.'
                : 'Choose a workspace plan below to provision your private 3-tab Console immediately.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(
                [
                  {
                    plan: 'tripwire_19',
                    cycle: 'one_time',
                    title: '$19 One-Time Audit Pass',
                    badge: 'NO SUBSCRIPTION',
                    desc: '1 domain · Full Tab 2 Fix Bundle (JSON-LD, /agents.md, /llms.txt) · $19 credits if you subscribe in 7d.',
                    cta: 'Buy $19 Pass →',
                  },
                  {
                    plan: 'starter_49',
                    cycle: 'monthly',
                    title: gateEligibleForTrial
                      ? '$49/mo Starter (7-Day Free Trial)'
                      : '$49/mo Starter Console',
                    badge: gateEligibleFor19Credit
                      ? '-$19 CREDIT'
                      : gateEligibleForTrial
                        ? '$0 TODAY · 7D TRIAL'
                        : '1 DOMAIN',
                    desc: '1 domain · Weekly drift alerts · Prompt Discovery · Browser + Edge Bot Crawl Logger.',
                    cta: gateEligibleForTrial
                      ? 'Start 7-Day Trial →'
                      : 'Activate →',
                  },
                  {
                    plan: 'pro_99',
                    cycle: 'monthly',
                    title: gateEligibleForTrial
                      ? '$99/mo Pro + MCP (7-Day Free Trial)'
                      : '$99/mo Pro + Paid MCP',
                    badge: gateEligibleFor19Credit
                      ? '-$19 CREDIT'
                      : gateEligibleForTrial
                        ? 'MOST POPULAR · $0 TODAY'
                        : 'MOST POPULAR',
                    desc: gateEligibleForTrial
                      ? '3 domains · 100 prompts · Streamable HTTP /mcp keys (150 trial credits → 1,000/mo).'
                      : '3 domains · 100 prompts · 1,000 Streamable HTTP /mcp credits for Cursor & Claude.',
                    cta: gateEligibleForTrial
                      ? 'Start 7-Day Trial →'
                      : 'Activate →',
                  },
                  {
                    plan: 'agency_249',
                    cycle: 'monthly',
                    title: '$249/mo Agency Pipeline',
                    badge: gateEligibleFor19Credit
                      ? '-$19 CREDIT'
                      : 'WHITE-LABEL',
                    desc: '15 client domains · 400 prompts · Branded /audit/[slug] links · 5,000 /mcp credits.',
                    cta: 'Activate →',
                  },
                ] as const
              ).map((tier) => (
                <div
                  key={tier.plan}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '6px',
                    border: '1px solid var(--vs-border)',
                    background:
                      tier.plan === 'pro_99'
                        ? 'var(--vs-surface-warm)'
                        : 'var(--vs-surface)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: '1 1 220px' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '3px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <strong style={{ fontSize: '13.5px' }}>
                        {tier.title}
                      </strong>
                      <StatusBadge
                        tone={
                          tier.plan === 'pro_99' ||
                          (tier.plan === 'starter_49' && gateEligibleForTrial)
                            ? 'pass'
                            : 'neutral'
                        }
                      >
                        {tier.badge}
                      </StatusBadge>
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--vs-ink-secondary)',
                      }}
                    >
                      {tier.desc}
                    </div>
                  </div>
                  <a
                    href={buildGateCheckoutHref(tier.plan, tier.cycle)}
                    className={
                      tier.plan === 'pro_99' || tier.plan === 'starter_49'
                        ? 'vs-btn'
                        : 'vs-btn vs-btn-secondary'
                    }
                    style={{ padding: '7px 12px', fontSize: '12px' }}
                  >
                    {tier.cta}
                  </a>
                </div>
              ))}
            </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="vs-container" style={{ paddingTop: '28px', paddingBottom: '56px' }}>
      {/* Workspace Top Control Bar (2-Tier Clean Instrument Header) */}
      <div className="vs-bezel" style={{ marginBottom: '20px' }}>
        <div className="vs-card" style={{ overflow: 'hidden' }}>
          <div
            style={{
              padding: '14px 18px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px 16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span
                className="vs-mono"
                style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--vs-ink-muted)' }}
              >
                ACTIVE DOMAIN:
              </span>
              <select
                value={activeDomain?.id ?? ''}
                onChange={(e) => setSelectedDomainId(e.target.value)}
                className="vs-input"
                style={{ width: 'auto', minWidth: '240px', padding: '7px 10px' }}
                aria-label="Select tracked domain"
              >
                {data.domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.brand_name} ({new URL(d.domain_url).hostname})
                  </option>
                ))}
              </select>

              {activeDomain ? (
                <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={rescanningDomain || deletingDomain}
                    onClick={() => void handleRescanDomain()}
                    className="vs-btn vs-btn-secondary"
                    style={{ padding: '7px 11px', fontSize: '12px' }}
                    title="Run live HTTP & multi-engine re-scan on active domain"
                  >
                    {rescanningDomain ? 'Re-Scanning...' : '↻ Re-Scan'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportExecutiveAuditReport}
                    className="vs-btn vs-btn-secondary"
                    style={{ padding: '7px 11px', fontSize: '12px' }}
                    title="Download full Executive AI Search Report (.md)"
                  >
                    ↓ Export Audit (.md)
                  </button>
                  {!isProtectedDemoSeedDomain ? (
                    <button
                      type="button"
                      disabled={deletingDomain || rescanningDomain}
                      onClick={() => void handleDeleteDomain()}
                      className="vs-btn vs-btn-secondary"
                      style={{
                        padding: '7px 10px',
                        fontSize: '12px',
                        color: 'var(--vs-crit-fg)',
                      }}
                      title="Remove domain and purge its crawl snapshots"
                    >
                      {deletingDomain ? 'Removing...' : 'Remove'}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '9px', flexWrap: 'wrap' }}>
              <UxModeSwitch mode={uxMode} onChange={handleChangeUxMode} />
              <StatusBadge tone="pass">
                {`PLAN: ${data.profile.plan_tier.toUpperCase()}`}
              </StatusBadge>
              {!isGuided ? (
                <StatusBadge>
                  {`MCP CREDITS: ${data.profile.mcp_calls_used_this_month} / ${data.profile.mcp_calls_limit}`}
                </StatusBadge>
              ) : null}
              <Link
                href="/tutorial"
                className="vs-btn vs-btn-secondary"
                style={{ padding: '7px 11px', fontSize: '12px' }}
                title="Open 90-second interactive walkthrough of all 3 Console steps"
              >
                How to Use
              </Link>
              <form action="/api/billing/portal" method="POST">
                {accessToken ? (
                  <input type="hidden" name="access_token" value={accessToken} />
                ) : null}
                <button
                  type="submit"
                  className="vs-btn vs-btn-secondary"
                  style={{ padding: '7px 12px', fontSize: '12px' }}
                >
                  Manage Billing
                </button>
              </form>
              {accessToken ? (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="vs-btn vs-btn-secondary"
                  style={{ padding: '7px 12px', fontSize: '12px' }}
                  title={authEmail ?? 'Signed in'}
                >
                  Sign Out
                </button>
              ) : (
                <Link
                  href="/login"
                  className="vs-btn vs-btn-secondary"
                  style={{ padding: '7px 12px', fontSize: '12px' }}
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>

          <div
            style={{
              padding: '9px 18px',
              borderTop: '1px solid var(--vs-border)',
              background: 'var(--vs-surface-warm)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px 14px',
            }}
          >
            <form
              onSubmit={handleAddDomain}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}
            >
              <span
                className="vs-eyebrow"
                style={{ fontSize: '10.5px', marginRight: '2px' }}
              >
                ADD WEBSITE:
              </span>
              <input
                type="text"
                value={newDomainUrl}
                onChange={(e) => setNewDomainUrl(e.target.value)}
                placeholder="Add domain (e.g. stripe.com)"
                className="vs-input"
                style={{ width: '215px', padding: '6px 10px', fontSize: '12px', background: 'var(--vs-terminal)' }}
              />
              <button
                type="submit"
                disabled={addingDomain}
                className="vs-btn vs-btn-secondary"
                style={{ padding: '6px 12px', fontSize: '12px' }}
              >
                {addingDomain ? 'Scanning...' : '+ Scan Domain'}
              </button>
            </form>

            <span style={{ fontSize: '12px', color: 'var(--vs-ink-secondary)' }}>
              {isGuided ? (
                <>
                  <strong>Guided Mode active:</strong> calm, step-by-step view
                  with optional developer tools tucked neatly inside drawers.
                </>
              ) : (
                <>
                  <strong className="vs-mono">Pro Mode active:</strong> all HTTP
                  headers, multi-engine SoV tables, raw schema files &amp;{' '}
                  <code className="vs-mono">/mcp</code> controls expanded.
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {data.profile.plan_tier === 'tripwire_19' ? (
        <div
          className="vs-card"
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            background: 'var(--vs-surface-warm)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ fontSize: '12.5px', color: 'var(--vs-ink-secondary)' }}>
            <strong style={{ color: 'var(--vs-ink)' }}>
              $19 Audit Pass Upgrade Credit Active:
            </strong>{' '}
            Apply your $19 one-time pass toward Month 1 of automated weekly drift
            monitoring &amp; multi-engine prompt tracking.
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <a
              href={`/api/checkout?plan=starter_49&cycle=monthly&trial=0${
                activeDomain
                  ? `&domain=${encodeURIComponent(
                      new URL(activeDomain.domain_url).hostname
                    )}`
                  : ''
              }${
                accessToken
                  ? `&access_token=${encodeURIComponent(accessToken)}`
                  : ''
              }`}
              className="vs-btn vs-btn-secondary"
              style={{ padding: '6px 12px', fontSize: '12px' }}
            >
              Starter ($30 Month 1) →
            </a>
            <a
              href={`/api/checkout?plan=pro_99&cycle=monthly&trial=0${
                activeDomain
                  ? `&domain=${encodeURIComponent(
                      new URL(activeDomain.domain_url).hostname
                    )}`
                  : ''
              }${
                accessToken
                  ? `&access_token=${encodeURIComponent(accessToken)}`
                  : ''
              }`}
              className="vs-btn"
              style={{ padding: '6px 12px', fontSize: '12px' }}
            >
              Pro + MCP ($80 Month 1) →
            </a>
          </div>
        </div>
      ) : null}

      {handoffHostname ? (
        <div
          className="vs-card"
          style={{
            padding: '15px 18px',
            marginBottom: '16px',
            background: 'var(--vs-surface-warm)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ maxWidth: '720px' }}>
            <div className="vs-eyebrow" style={{ marginBottom: '3px' }}>
              READY TO AUDIT YOUR DOMAIN
            </div>
            <div style={{ fontWeight: 700, fontSize: '14.5px', marginBottom: '3px' }}>
              Scan <span className="vs-mono">{handoffHostname}</span> across
              ChatGPT, Gemini &amp; Perplexity
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--vs-ink-secondary)' }}>
              {activeDomain ? (
                <>
                  Your workspace is currently inspecting{' '}
                  <strong>{activeDomain.brand_name}</strong>.{' '}
                </>
              ) : null}
              Run a live 3-engine audit on{' '}
              <span className="vs-mono">{handoffHostname}</span> to inspect its AI
              Share of Voice, claim accuracy, and syntax-validated code fixes
              across all 3 tabs.
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              disabled={addingDomain}
              onClick={() => void scanDomainIntoWorkspace(handoffHostname)}
              className="vs-btn"
              style={{ padding: '8px 15px', fontSize: '12.5px' }}
            >
              {addingDomain
                ? `Scanning ${handoffHostname}...`
                : `+ Audit ${handoffHostname} Across 3 Engines`}
            </button>
            {!accessToken || data.profile.plan_tier === 'free' ? (
              <Link
                href={`/pricing?plan=tripwire_19&domain=${encodeURIComponent(
                  handoffHostname
                )}`}
                className="vs-btn vs-btn-secondary"
                style={{ padding: '8px 13px', fontSize: '12.5px' }}
              >
                Get Permanent Audit + Fixes — $19
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => setDismissedHandoffHost(handoffHostname)}
              className="vs-btn vs-btn-secondary"
              style={{ padding: '8px 11px', fontSize: '12px' }}
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {bannerError ? (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: '14px',
            borderRadius: '5px',
            background: 'var(--vs-crit-bg)',
            border: '1px solid var(--vs-crit-border)',
            color: 'var(--vs-crit-fg)',
            fontSize: '13px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <span>{bannerError}</span>
          {/upgrade|\$19|limit reached/i.test(bannerError) ? (
            <Link
              href={`/pricing${
                handoffHostname
                  ? `?domain=${encodeURIComponent(handoffHostname)}`
                  : activeDomain
                    ? `?domain=${encodeURIComponent(
                        new URL(activeDomain.domain_url).hostname
                      )}`
                    : ''
              }`}
              className="vs-btn vs-btn-secondary"
              style={{ padding: '5px 11px', fontSize: '12px' }}
            >
              View Plans &amp; $19 Audit Pass →
            </Link>
          ) : null}
        </div>
      ) : null}

      {bannerSuccess ? (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: '14px',
            borderRadius: '5px',
            background: 'var(--vs-pass-bg)',
            border: '1px solid var(--vs-pass-border)',
            color: 'var(--vs-pass-fg)',
            fontSize: '13px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <span>
            {bannerSuccess}
            {props.upgradedPlan &&
            !accessToken &&
            Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)
              ? ' Check your checkout email for your one-click sign-in link, or sign in below to load your private Fix Bundle.'
              : ''}
          </span>
          {props.upgradedPlan &&
          !accessToken &&
          Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) ? (
            <Link
              href={`/login?tab=tab2_fixes${
                props.initialDomainQuery
                  ? `&domain=${encodeURIComponent(props.initialDomainQuery)}`
                  : ''
              }${
                props.upgradedPlan
                  ? `&upgraded=${encodeURIComponent(props.upgradedPlan)}`
                  : ''
              }${props.trialActive ? '&trial=7d' : ''}`}
              className="vs-btn vs-btn-secondary"
              style={{ padding: '5px 11px', fontSize: '12px' }}
            >
              Sign In with Checkout Email →
            </Link>
          ) : null}
        </div>
      ) : null}

      {(props.trialActive ||
        (data.profile.plan_tier === 'pro_99' &&
          data.profile.mcp_calls_limit === 150)) &&
      !dismissedTrialChecklist ? (
        <div
          className="vs-card"
          style={{
            padding: '15px 18px',
            marginBottom: '16px',
            background: 'var(--vs-surface-warm)',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              marginBottom: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="vs-eyebrow" style={{ color: 'var(--vs-ink)' }}>
                7-DAY FREE TRIAL ROADMAP · GET LIVE CRAWL PROOF BEFORE DAY 7
              </span>
              <StatusBadge tone="pass">$0.00 CHARGED TODAY</StatusBadge>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={sendingTrialGuide}
                onClick={() => void handleSendTrialQuickstartEmail()}
                className="vs-btn vs-btn-secondary"
                style={{ padding: '4px 10px', fontSize: '11.5px' }}
                title="Email yourself a direct laptop link & 3-step AI Fix Prompt guide"
              >
                {sendingTrialGuide
                  ? 'Sending...'
                  : 'Email Me Step-by-Step Link'}
              </button>
              <button
                type="button"
                onClick={() => setDismissedTrialChecklist(true)}
                className="vs-btn vs-btn-secondary"
                style={{ padding: '4px 10px', fontSize: '11.5px' }}
              >
                Dismiss
              </button>
            </div>
          </div>
          <div className="vs-grid-2" style={{ gap: '12px', fontSize: '12.5px' }}>
            <div style={{ color: 'var(--vs-ink-secondary)', lineHeight: 1.55 }}>
              <strong style={{ color: 'var(--vs-ink)' }}>
                1. Day 1 — Lock Truth &amp; Ship Code Fixes:
              </strong>{' '}
              Confirm your Brand Truth Sheet in{' '}
              <button
                type="button"
                onClick={() => setActiveTab('tab1_visibility')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  fontWeight: 600,
                  textDecoration: 'underline',
                  color: 'var(--vs-ink)',
                }}
              >
                Step 01
              </button>
              , then copy the{' '}
              <button
                type="button"
                onClick={() => setActiveTab('tab2_fixes')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  fontWeight: 600,
                  textDecoration: 'underline',
                  color: 'var(--vs-ink)',
                }}
              >
                Step 02 1-Click AI Fix Prompt
              </button>{' '}
              into Claude, Cursor, Antigravity, or Shopify and run{' '}
              <code className="vs-mono">✓ Verify Live Fixes</code>.
            </div>
            <div style={{ color: 'var(--vs-ink-secondary)', lineHeight: 1.55 }}>
              <strong style={{ color: 'var(--vs-ink)' }}>
                2. Days 3–7 — Track Bot Crawls &amp; Weekly Lift:
              </strong>{' '}
              Watch live <code className="vs-mono">GPTBot</code> and{' '}
              <code className="vs-mono">PerplexityBot</code> hits appear in your
              Step 01 Crawl Ledger as AI engines re-index your facts. Stay on for
              Monday Share-of-Voice digests{data.profile.plan_tier === 'pro_99' ? ' and your full 1,000 /mcp monthly credit step-up' : ''}, or cancel anytime via{' '}
              <strong style={{ color: 'var(--vs-ink)' }}>Manage Billing</strong>.
            </div>
          </div>
        </div>
      ) : null}

      {/* Strict 3-Tab Layout */}
      <ThreeTabShell activeTab={activeTab} onSelectTab={setActiveTab} mode={uxMode}>
        {!activeDomain ? (
          <div
            className="vs-card"
            style={{
              padding: '32px',
              marginBottom: activeTab === 'tab3_offsite' ? '24px' : undefined,
            }}
          >
            <div className="vs-eyebrow" style={{ marginBottom: '6px' }}>
              PRIVATE WORKSPACE READY · 0 DOMAINS TRACKED
            </div>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '21px' }}>
              Add your website to start your 3-engine AI audit
            </h2>
            <p
              style={{
                margin: '0 0 18px 0',
                fontSize: '14px',
                color: 'var(--vs-ink-secondary)',
                maxWidth: '660px',
                lineHeight: 1.55,
              }}
            >
              Enter your primary domain below. Verisource probes{' '}
              <code className="vs-mono">GPTBot</code>,{' '}
              <code className="vs-mono">OAI-SearchBot</code>,{' '}
              <code className="vs-mono">PerplexityBot</code>,{' '}
              <code className="vs-mono">ClaudeBot</code>, and{' '}
              <code className="vs-mono">Google-Extended</code>, checks ChatGPT,
              Gemini, and Perplexity buyer prompts, and generates your
              syntax-validated <code className="vs-mono">JSON-LD</code>,{' '}
              <code className="vs-mono">/agents.md</code>, and{' '}
              <code className="vs-mono">/llms.txt</code> Fix Bundle.
            </p>
            <form
              onSubmit={handleAddDomain}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                maxWidth: '580px',
              }}
            >
              <input
                type="text"
                required
                value={newDomainUrl}
                onChange={(e) => setNewDomainUrl(e.target.value)}
                placeholder="yourcompany.com"
                className="vs-input vs-mono"
                style={{ flex: '1 1 260px', fontSize: '13.5px' }}
              />
              <button
                type="submit"
                disabled={addingDomain}
                className="vs-btn"
                style={{ padding: '10px 18px' }}
              >
                {addingDomain
                  ? 'Scanning Across 3 AI Engines...'
                  : '+ Scan My Website →'}
              </button>
            </form>
          </div>
        ) : null}

        {activeTab === 'tab1_visibility' && activeDomain ? (
          <div>
            {isGuided ? (
              <div style={{ marginBottom: '16px' }}>
                <GuidedExplainerBanner
                  stepLabel="STEP 01 OF 03 · WHAT WE FOUND ON YOUR WEBSITE"
                  title="Start here: see what needs to be fixed—then let your AI fix it in Step 02"
                  description="Review your step-by-step site action plan below, confirm your real prices in 'Your Real Business Facts', and click 'Fix With 1-Click AI Prompt →' to update your site without coding."
                  glossary={[
                    {
                      term: 'AI Visibility',
                      meaning: 'How often AI recommends your business (0–100)',
                    },
                    {
                      term: 'Fact Accuracy',
                      meaning: 'Whether AI states your real prices & policies',
                    },
                    {
                      term: '1-Click AI Prompt',
                      meaning: 'Ready-made prompt you paste into ChatGPT, Claude, or Cursor',
                    },
                  ]}
                />
              </div>
            ) : null}

            <ConsoleQuickJumpBar
              mode={uxMode}
              anchors={
                isGuided
                  ? [
                      { id: 'vs-step1-overview', label: '1. Score & Action Plan' },
                      { id: 'vs-step1-truth', label: '2. Your Real Business Facts' },
                      { id: 'vs-step1-engines', label: '3. Engine Breakdown' },
                      { id: 'vs-step1-crawlers', label: '4. Bot & Visitor Logs' },
                    ]
                  : [
                      { id: 'vs-step1-overview', label: '01 · Score & Uplift' },
                      { id: 'vs-step1-engines', label: '02 · Engine SoV & Sentiment' },
                      { id: 'vs-step1-truth', label: '03 · Claim Watchdog & Truth' },
                      { id: 'vs-step1-crawlers', label: '04 · WAF, Crawl & Pixel' },
                    ]
              }
              rightHint={
                isGuided
                  ? '4 calm sections · ~2 min review'
                  : '4 telemetry zones · live HTTP & snapshot stream'
              }
            />

            <div id="vs-step1-overview" className="vs-console-zone-first">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 1 OF 4' : 'ZONE 01 · SCORE LEDGER'}
                title={
                  isGuided
                    ? 'Your Overall AI Score & Priority Action Plan'
                    : 'Visibility Score, Claim Accuracy & Remediation Delta'
                }
                howToUse={
                  isGuided
                    ? 'How to use: Read your top 2–3 priority fixes below, then click the button on any item to jump straight to your 1-Click AI Fix Prompt.'
                    : 'Tracks composite 3-engine Share of Voice, Brand Truth accuracy, verified AI referral orders, and Before → After score uplift.'
                }
                badgeText={
                  activeDomain.visibility_score >= 70
                    ? 'STRONG BASELINE'
                    : 'ACTION RECOMMENDED'
                }
                badgeTone={activeDomain.visibility_score >= 70 ? 'pass' : 'warn'}
              />

            {/* Metric Summary Strip */}
            <div
              className="vs-card vs-ledger-strip-4"
              style={{ marginBottom: '14px' }}
            >
              <div>
                <MetricLedgerCell
                  label={isGuided ? 'AI Visibility Score' : 'AI Share of Voice'}
                  value={activeDomain.visibility_score}
                  suffix="/ 100"
                  tone={activeDomain.visibility_score < 50 ? 'warn' : 'pass'}
                  sublabel={
                    activeScoreDelta
                      ? activeScoreDelta.visibilityDelta > 0
                        ? `${
                            activeScoreDelta.baselineLabel === 'initial_audit'
                              ? 'Baseline'
                              : 'Prev'
                          } ${activeScoreDelta.previousVisibilityScore} → ${
                            activeScoreDelta.currentVisibilityScore
                          } (+${activeScoreDelta.visibilityDelta} pts)`
                        : activeScoreDelta.visibilityDelta < 0
                          ? `Prev ${activeScoreDelta.previousVisibilityScore} → ${activeScoreDelta.currentVisibilityScore} (${activeScoreDelta.visibilityDelta} pts)`
                          : `Verified ${activeScoreDelta.previousVisibilityScore} → ${activeScoreDelta.currentVisibilityScore} (0 pts)`
                      : 'ChatGPT · Gemini · Perplexity'
                  }
                />
              </div>
              <div>
                <MetricLedgerCell
                  label={isGuided ? 'Fact Accuracy' : 'Brand Truth Accuracy'}
                  value={`${activeDomain.accuracy_score}%`}
                  tone={activeDomain.accuracy_score < 85 ? 'critical' : 'pass'}
                  sublabel={
                    activeScoreDelta && activeScoreDelta.accuracyDelta !== 0
                      ? `${activeScoreDelta.previousAccuracyScore}% → ${
                          activeScoreDelta.currentAccuracyScore
                        }% (${
                          activeScoreDelta.accuracyDelta > 0 ? '+' : ''
                        }${activeScoreDelta.accuracyDelta}%)`
                      : isGuided
                        ? `${flaggedSnapshots.length} AI answer(s) w/ wrong facts`
                        : `${flaggedSnapshots.length} engine snapshot(s) w/ conflicts`
                  }
                />
              </div>
              <div>
                <MetricLedgerCell
                  label="AI Referral Visits"
                  value={totalAiVisits}
                  sublabel={
                    isGuided
                      ? 'Visitors sent by AI engines'
                      : 'Attributed via utm_source + referrer'
                  }
                />
              </div>
              <div>
                <MetricLedgerCell
                  label={isGuided ? 'AI-Referred Sales' : 'Verified AI Checkout Revenue'}
                  value={`$${totalAiRevenueUsd.toFixed(2)}`}
                  tone="pass"
                  sublabel={
                    isGuided
                      ? 'Completed orders from AI clicks'
                      : 'Origin-verified conversion events'
                  }
                />
              </div>
            </div>

            {/* Before -> After Remediation Proof Bar */}
            <div
              className="vs-card"
              style={{
                padding: '10px 16px',
                marginBottom: '22px',
                background:
                  activeScoreDelta && activeScoreDelta.visibilityDelta > 0
                    ? 'var(--vs-surface-warm)'
                    : 'var(--vs-surface-subtle)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '12.5px',
                }}
              >
                <span className="vs-eyebrow" style={{ color: 'var(--vs-ink)' }}>
                  BEFORE → AFTER REMEDIATION PROOF
                </span>
                {activeScoreDelta && activeScoreDelta.visibilityDelta > 0 ? (
                  <span style={{ color: 'var(--vs-ink-secondary)' }}>
                    AI Visibility moved from{' '}
                    <strong className="vs-mono">
                      {activeScoreDelta.previousVisibilityScore}/100
                    </strong>{' '}
                    to{' '}
                    <strong className="vs-mono">
                      {activeScoreDelta.currentVisibilityScore}/100 (+
                      {activeScoreDelta.visibilityDelta} pts)
                    </strong>
                    {activeScoreDelta.accuracyDelta > 0
                      ? ` · Fact accuracy ${activeScoreDelta.previousAccuracyScore}% → ${activeScoreDelta.currentAccuracyScore}% (+${activeScoreDelta.accuracyDelta}%)`
                      : ''}
                    .
                  </span>
                ) : activeScoreDelta ? (
                  <span style={{ color: 'var(--vs-ink-secondary)' }}>
                    Latest live check:{' '}
                    <strong className="vs-mono">
                      {activeScoreDelta.previousVisibilityScore}/100 →{' '}
                      {activeScoreDelta.currentVisibilityScore}/100 (
                      {activeScoreDelta.visibilityDelta >= 0
                        ? `+${activeScoreDelta.visibilityDelta}`
                        : activeScoreDelta.visibilityDelta}{' '}
                      pts)
                    </strong>
                    . Publish pending Tab 2 fixes to lift visibility.
                  </span>
                ) : (
                  <span style={{ color: 'var(--vs-ink-secondary)' }}>
                    Baseline locked at{' '}
                    <strong className="vs-mono">
                      {activeDomain.visibility_score}/100
                    </strong>{' '}
                    ({appliedOnSiteFixesCount}/{onSiteDomainFixes.length} on-site
                    fixes live). Publish Tab 2 fixes, then run{' '}
                    <strong>✓ Verify Live Fixes</strong> to record score uplift.
                  </span>
                )}
              </div>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                {activeScoreDelta && activeScoreDelta.visibilityDelta > 0 ? (
                  <StatusBadge tone="pass">
                    +{activeScoreDelta.visibilityDelta} PTS VERIFIED
                  </StatusBadge>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('tab2_fixes')}
                    className="vs-btn vs-btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '11.5px' }}
                  >
                    {isGuided ? 'Open Step 2 Fixes →' : 'Inspect Tab 2 Fixes →'}
                  </button>
                )}
              </div>
            </div>

            {/* M52: Plain-English Site Diagnosis & 1-Click Action Plan (Guided Mode) */}
            {isGuided && activePlainDiagnosis ? (
              <div
                className="vs-card"
                style={{
                  marginBottom: '22px',
                  overflow: 'hidden',
                  border: '1px solid var(--vs-ink)',
                }}
              >
                <div
                  style={{
                    padding: '13px 16px',
                    background: 'var(--vs-surface-warm)',
                    borderBottom: '1px solid var(--vs-border)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        marginBottom: '3px',
                      }}
                    >
                      <span
                        className="vs-eyebrow"
                        style={{ color: 'var(--vs-ink)' }}
                      >
                        SITE DIAGNOSIS &amp; ACTION PLAN · WHAT NEEDS TO BE FIXED ON{' '}
                        {activeDomainHostname.toUpperCase()}
                      </span>
                      <StatusBadge tone="pass">NO CODING NEEDED</StatusBadge>
                    </div>
                    <strong style={{ fontSize: '14.5px', display: 'block' }}>
                      {activePlainDiagnosis.headline}
                    </strong>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--vs-ink-secondary)',
                        marginTop: '2px',
                      }}
                    >
                      {activePlainDiagnosis.plainTakeaway}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handlePlainDiagnosisAction('copy_ai_fix_prompt_step2')
                    }
                    className="vs-btn"
                    style={{ padding: '8px 14px', fontSize: '12.5px' }}
                  >
                    Open Step 02: 1-Click AI Fix Prompt →
                  </button>
                </div>

                <div
                  style={{
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  {activePlainDiagnosis.issues.map((item, idx) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '6px',
                        border: '1px solid var(--vs-border)',
                        background:
                          item.severity === 'fix_first'
                            ? 'var(--vs-crit-bg)'
                            : item.severity === 'healthy'
                              ? 'var(--vs-pass-bg)'
                              : 'var(--vs-surface-subtle)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div style={{ flex: '1 1 480px' }}>
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '8px',
                            marginBottom: '4px',
                          }}
                        >
                          <StatusBadge
                            tone={
                              item.severity === 'fix_first'
                                ? 'critical'
                                : item.severity === 'healthy'
                                  ? 'pass'
                                  : 'warn'
                            }
                          >
                            {item.badgeLabel}
                          </StatusBadge>
                          <strong style={{ fontSize: '13.5px' }}>
                            {idx + 1}. {item.whatIsWrong}
                          </strong>
                        </div>
                        <div
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--vs-ink-secondary)',
                            lineHeight: 1.48,
                          }}
                        >
                          <strong style={{ color: 'var(--vs-ink)' }}>
                            Why this costs you customers:
                          </strong>{' '}
                          {item.whyItMatters}{' '}
                          <strong style={{ color: 'var(--vs-ink)' }}>
                            How to fix:
                          </strong>{' '}
                          {item.howToFixPlain}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handlePlainDiagnosisAction(item.actionTarget)
                        }
                        className={
                          item.actionTarget === 'copy_ai_fix_prompt_step2'
                            ? 'vs-btn'
                            : 'vs-btn vs-btn-secondary'
                        }
                        style={{ padding: '7px 12px', fontSize: '12px' }}
                      >
                        {item.actionLabel}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            </div>

            {/* Zone: Engine-by-Engine Citation Share & Sentiment (Collapsed by default in Guided Mode so non-pros aren't overwhelmed; Open in Pro Mode) */}
            <div id="vs-step1-engines" className="vs-console-zone">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 2 OF 4 · OPTIONAL DETAIL' : 'ZONE 02 · MULTI-ENGINE SOV'}
                title={
                  isGuided
                    ? 'How ChatGPT, Gemini & Perplexity Each Rank You'
                    : 'Engine-by-Engine Citation Share, Framing Polarity & Rival SoV'
                }
                howToUse={
                  isGuided
                    ? 'How to use: Optional breakdown—open the drawer below anytime if you want to compare how each AI search engine scores you against competitors.'
                    : 'Click any engine card to filter the Snapshot Diff table below, or click Build vs. Page → on any named competitor to draft a comparison route.'
                }
                badgeText={isGuided ? 'OPTIONAL BREAKDOWN' : '3 ENGINES TRACKED'}
              />

              <details className="vs-disclosure" open={!isGuided}>
                <summary className="vs-disclosure-summary">
                  <div style={{ maxWidth: '760px' }}>
                    <strong style={{ fontSize: '13.5px', display: 'block', marginBottom: '2px' }}>
                      {isGuided
                        ? 'Detailed AI Engine Breakdown & Competitor Comparison (ChatGPT · Gemini · Perplexity)'
                        : 'Multi-Engine Citation Share & Head-to-Head Rival Share of Voice'}
                    </strong>
                    <span style={{ fontSize: '12.5px', color: 'var(--vs-ink-secondary)' }}>
                      {isGuided
                        ? 'See mention rate, footnote citation rate, and which competitors are named instead of you.'
                        : 'Granular mention vs. cited URL split, sentiment framing polarity, and entity SoV bars.'}
                    </span>
                  </div>
                  <span className="vs-disclosure-pill">Engine Scores</span>
                </summary>

                <div className="vs-disclosure-body">
            {/* Engine-by-Engine Citation Share Strip + 1-Click Engine Filter */}
            <div className="vs-card" style={{ marginBottom: '22px', overflow: 'hidden' }}>
              <div
                style={{
                  padding: '10px 16px',
                  borderBottom: '1px solid var(--vs-border)',
                  background: 'var(--vs-surface-subtle)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span className="vs-eyebrow" style={{ color: 'var(--vs-ink)' }}>
                    ENGINE-BY-ENGINE CITATION SHARE
                  </span>
                  <span style={{ fontSize: '12px', color: 'var(--vs-ink-muted)' }}>
                    {isGuided
                      ? 'Click an engine to inspect only its answers below'
                      : 'Prompt mention rate & best rank across tracked retrieval engines'}
                  </span>
                </div>

                <div
                  className="vs-pill-group"
                  role="group"
                  aria-label="Filter answers by AI engine"
                >
                  {(
                    [
                      {
                        id: 'all',
                        label: `All (${domainSnapshots.length})`,
                      },
                      ...engineCitationShare.map((item) => ({
                        id: item.aiEngine,
                        label: `${item.shortLabel} (${item.totalSnapshots})`,
                      })),
                    ] as const
                  ).map((pill) => {
                    const active = selectedEngineFilter === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        className="vs-pill-btn vs-pill-btn-sm"
                        data-active={active ? 'true' : 'false'}
                        onClick={() => setSelectedEngineFilter(pill.id)}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="vs-ledger-strip-3">
                {engineCitationShare.map((item) => {
                  const isFiltered = selectedEngineFilter === item.aiEngine;
                  const cellTone: 'pass' | 'warn' | 'critical' =
                    item.hallucinationCount > 0 ||
                    (item.totalSnapshots > 0 && item.mentionedCount === 0)
                      ? 'critical'
                      : item.mentionRatePct >= 66
                        ? 'pass'
                        : 'warn';
                  const sublabel =
                    item.totalSnapshots === 0
                      ? 'Click Re-Scan to record snapshots'
                      : item.mentionedCount > 0
                        ? `Mention ${item.mentionRatePct}% · Cited URL ${item.citationRatePct}% · Best #${item.bestRank ?? 1}${
                            item.hallucinationCount > 0
                              ? ` · ${item.hallucinationCount} conflict(s)`
                              : ''
                          }`
                        : `Mention 0% · Cited URL ${item.citationRatePct}%${
                            item.topRivals.length > 0
                              ? ` · Rivals: ${item.topRivals.join(', ')}`
                              : ' · Rivals cited instead'
                          }`;

                  return (
                    <div
                      key={item.aiEngine}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        setSelectedEngineFilter((prev) =>
                          prev === item.aiEngine ? 'all' : item.aiEngine
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedEngineFilter((prev) =>
                            prev === item.aiEngine ? 'all' : item.aiEngine
                          );
                        }
                      }}
                      style={{
                        cursor: 'pointer',
                        background: isFiltered
                          ? 'var(--vs-surface-warm)'
                          : undefined,
                        transition: 'background 120ms ease',
                      }}
                      title={`Filter answers by ${item.engineLabel}`}
                    >
                      <MetricLedgerCell
                        label={item.engineLabel}
                        value={`${item.mentionedCount} / ${item.totalSnapshots}`}
                        suffix="mentioned"
                        tone={cellTone}
                        sublabel={sublabel}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Brand Sentiment Framing & Head-to-Head Rival Share of Voice */}
            {brandSentimentAndSov ? (
              <div
                className="vs-card"
                style={{ marginBottom: '22px', overflow: 'hidden' }}
              >
                <div
                  style={{
                    padding: '10px 16px',
                    borderBottom: '1px solid var(--vs-border)',
                    background: 'var(--vs-surface-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span className="vs-eyebrow" style={{ color: 'var(--vs-ink)' }}>
                      BRAND SENTIMENT FRAMING &amp; RIVAL SHARE OF VOICE
                    </span>
                    <span
                      style={{ fontSize: '12px', color: 'var(--vs-ink-muted)' }}
                    >
                      {isGuided
                        ? 'Whether AI recommends your business positively vs. naming competitors instead'
                        : 'Answer framing polarity & head-to-head entity share across tracked prompts'}
                    </span>
                  </div>
                  <StatusBadge
                    tone={
                      brandSentimentAndSov.dominantFraming === 'recommended'
                        ? 'pass'
                        : brandSentimentAndSov.dominantFraming === 'cautionary' ||
                            brandSentimentAndSov.dominantFraming === 'invisible'
                          ? 'critical'
                          : 'warn'
                    }
                  >
                    DOMINANT FRAMING:{' '}
                    {brandSentimentAndSov.dominantFraming.toUpperCase()} ·{' '}
                    {brandSentimentAndSov.sentimentScore}/100
                  </StatusBadge>
                </div>

                <div
                  className="vs-grid-2"
                  style={{ padding: '16px', gap: '18px', alignItems: 'center' }}
                >
                  <div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                        gap: '10px',
                        marginBottom: '10px',
                      }}
                    >
                      <div
                        style={{
                          padding: '10px 12px',
                          borderRadius: '6px',
                          border: '1px solid var(--vs-border)',
                          background: 'var(--vs-surface-subtle)',
                        }}
                      >
                        <div
                          className="vs-mono"
                          style={{
                            fontSize: '11px',
                            color: 'var(--vs-ink-muted)',
                            marginBottom: '3px',
                          }}
                        >
                          RECOMMENDED
                        </div>
                        <strong
                          className="vs-mono"
                          style={{
                            fontSize: '17px',
                            color: 'var(--vs-pass-fg)',
                          }}
                        >
                          {brandSentimentAndSov.recommendedPct}%
                        </strong>
                        <div
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          {brandSentimentAndSov.recommendedCount} answer(s)
                        </div>
                      </div>

                      <div
                        style={{
                          padding: '10px 12px',
                          borderRadius: '6px',
                          border: '1px solid var(--vs-border)',
                          background: 'var(--vs-surface-subtle)',
                        }}
                      >
                        <div
                          className="vs-mono"
                          style={{
                            fontSize: '11px',
                            color: 'var(--vs-ink-muted)',
                            marginBottom: '3px',
                          }}
                        >
                          NEUTRAL LISTING
                        </div>
                        <strong className="vs-mono" style={{ fontSize: '17px' }}>
                          {brandSentimentAndSov.neutralPct}%
                        </strong>
                        <div
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          {brandSentimentAndSov.neutralCount} answer(s)
                        </div>
                      </div>

                      <div
                        style={{
                          padding: '10px 12px',
                          borderRadius: '6px',
                          border: '1px solid var(--vs-border)',
                          background: 'var(--vs-surface-subtle)',
                        }}
                      >
                        <div
                          className="vs-mono"
                          style={{
                            fontSize: '11px',
                            color: 'var(--vs-ink-muted)',
                            marginBottom: '3px',
                          }}
                        >
                          CAUTION / DRIFT
                        </div>
                        <strong
                          className="vs-mono"
                          style={{
                            fontSize: '17px',
                            color:
                              brandSentimentAndSov.cautionaryCount > 0
                                ? 'var(--vs-crit-fg)'
                                : 'var(--vs-ink)',
                          }}
                        >
                          {brandSentimentAndSov.cautionaryPct}%
                        </strong>
                        <div
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          {brandSentimentAndSov.cautionaryCount} conflict(s)
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--vs-ink-secondary)',
                      }}
                    >
                      Average citation rank when mentioned:{' '}
                      <strong className="vs-mono">
                        {brandSentimentAndSov.averageRank !== null
                          ? `#${brandSentimentAndSov.averageRank}`
                          : 'OMITTED'}
                      </strong>{' '}
                      · Omitted in{' '}
                      <strong className="vs-mono">
                        {brandSentimentAndSov.omittedCount}
                      </strong>{' '}
                      of {domainSnapshots.length} tracked engine snapshot(s).
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div
                      className="vs-mono"
                      style={{ fontSize: '11px', color: 'var(--vs-ink-muted)' }}
                    >
                      HEAD-TO-HEAD ENTITY SHARE OF VOICE (TOP RIVALS)
                    </div>
                    {brandSentimentAndSov.headToHeadSov.map((row) => (
                      <div key={row.entityName}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '12.5px',
                            marginBottom: '3px',
                          }}
                        >
                          <span style={{ fontWeight: row.isTargetBrand ? 700 : 500 }}>
                            {row.entityName}{' '}
                            {row.isTargetBrand ? (
                              <span
                                className="vs-mono"
                                style={{
                                  fontSize: '10.5px',
                                  color: 'var(--vs-pass-fg)',
                                  marginLeft: '4px',
                                }}
                              >
                                (YOUR BRAND)
                              </span>
                            ) : null}
                          </span>
                          <span
                            className="vs-mono"
                            style={{
                              fontSize: '12px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <span>
                              {row.shareOfVoicePct}% ({row.mentions} mentions)
                            </span>
                            {!row.isTargetBrand ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setCitationBlueprintType('vs_competitor');
                                  setCustomCitationRival(row.entityName);
                                  setExpandedCitationPageStudio(true);
                                  setActiveTab('tab2_fixes');
                                }}
                                className="vs-btn vs-btn-secondary"
                                style={{
                                  padding: '2px 7px',
                                  fontSize: '10.5px',
                                  fontFamily: 'var(--vs-sans)',
                                }}
                                title={`Generate ${activeDomain.brand_name} vs. ${row.entityName} comparison page in Step 02`}
                              >
                                Build vs. Page →
                              </button>
                            ) : null}
                          </span>
                        </div>
                        <div
                          style={{
                            height: '6px',
                            borderRadius: '999px',
                            background: 'var(--vs-border)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${Math.max(row.shareOfVoicePct, row.mentions > 0 ? 6 : 0)}%`,
                              height: '100%',
                              background: row.isTargetBrand
                                ? 'var(--vs-pass-fg)'
                                : 'var(--vs-ink-muted)',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
                </div>
              </details>
            </div>

            {/* Zone: Hallucination Watchdog + 1-Click Truth Sheet */}
            <div id="vs-step1-truth" className="vs-console-zone">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 3 OF 4 · IMPORTANT' : 'ZONE 03 · CLAIM WATCHDOG & TRUTH SHEET'}
                title={
                  isGuided
                    ? 'Check What AI Tells Buyers & Confirm Your Real Business Facts'
                    : 'Engine Answer Snapshots, Hallucination Diff & Brand Truth Sheet'
                }
                howToUse={
                  isGuided
                    ? 'How to use: Read what AI currently says on the left, make sure your real prices and rules on the right are accurate, and click Save Facts so Step 02 builds 100% accurate fixes.'
                    : 'Audits raw engine excerpts against your verified Brand Truth Sheet and regenerates syntax-validated JSON-LD, /agents.md, and /llms.txt artifacts on save.'
                }
                badgeText={
                  flaggedSnapshots.length > 0
                    ? `${flaggedSnapshots.length} CLAIM CONFLICT(S)`
                    : 'FACTS VERIFIED'
                }
                badgeTone={flaggedSnapshots.length > 0 ? 'critical' : 'pass'}
              />

            {/* Module 1: Hallucination Watchdog + 1-Click Truth Sheet */}
            <div className="vs-grid-split" style={{ marginBottom: '24px' }}>
              <div className="vs-card vs-table-wrap">
                <div
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--vs-border)',
                    background: 'var(--vs-surface-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <strong style={{ fontSize: '13.5px' }}>
                    {isGuided
                      ? 'What AI Engines Tell Buyers Right Now'
                      : 'Module 1 — AI Hallucination & Claim Watchdog'}
                  </strong>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <StatusBadge
                      tone={flaggedSnapshots.length > 0 ? 'critical' : 'pass'}
                    >
                      {flaggedSnapshots.length > 0
                        ? `${flaggedSnapshots.length} RED ALERT(S)`
                        : 'ALL CLAIMS VERIFIED'}
                    </StatusBadge>
                    <button
                      type="button"
                      disabled={sendingAlert || sendingDigest}
                      onClick={() => void handleSendDriftAlert()}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '11.5px' }}
                      title="Dispatch or preview urgent hallucination drift email"
                    >
                      {sendingAlert
                        ? 'Dispatching...'
                        : isGuided
                          ? 'Preview Mistake Alert'
                          : 'Send Drift Alert'}
                    </button>
                    <button
                      type="button"
                      disabled={sendingDigest || sendingAlert}
                      onClick={() => void handleSendWeeklyDigest()}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '5px 10px', fontSize: '11.5px' }}
                      title="Generate or dispatch Monday weekly executive client summary"
                    >
                      {sendingDigest
                        ? 'Building...'
                        : isGuided
                          ? 'Weekly Summary Email'
                          : 'Weekly Client Digest'}
                    </button>
                  </div>
                </div>

                {/* Automated Report Cadence & Day Picker */}
                <div
                  id="vs-report-schedule-bar"
                  style={{
                    padding: '10px 14px',
                    borderBottom: '1px solid var(--vs-border)',
                    background: 'var(--vs-surface-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span
                      className="vs-mono"
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: 'var(--vs-ink-muted)',
                      }}
                    >
                      REPORT SCHEDULE:
                    </span>
                    <select
                      aria-label="Automated report frequency"
                      value={reportFrequency}
                      onChange={(e) =>
                        setReportFrequency(e.target.value as DigestFrequency)
                      }
                      className="vs-input vs-mono"
                      style={{
                        width: 'auto',
                        padding: '4px 8px',
                        fontSize: '11.5px',
                        height: '28px',
                      }}
                    >
                      <option value="weekly">Weekly</option>
                      <option value="daily">Daily</option>
                      <option value="monthly">Monthly</option>
                      <option value="off">Paused</option>
                    </select>

                    {reportFrequency === 'weekly' ? (
                      <select
                        aria-label="Weekly report day"
                        value={reportDayOfWeek}
                        onChange={(e) =>
                          setReportDayOfWeek(Number(e.target.value))
                        }
                        className="vs-input vs-mono"
                        style={{
                          width: 'auto',
                          padding: '4px 8px',
                          fontSize: '11.5px',
                          height: '28px',
                        }}
                      >
                        {WEEKDAY_NAMES.map((dayName, idx) => (
                          <option key={dayName} value={idx}>
                            Every {dayName}
                          </option>
                        ))}
                      </select>
                    ) : null}

                    {reportFrequency === 'monthly' ? (
                      <select
                        aria-label="Monthly report day"
                        value={reportDayOfMonth}
                        onChange={(e) =>
                          setReportDayOfMonth(Number(e.target.value))
                        }
                        className="vs-input vs-mono"
                        style={{
                          width: 'auto',
                          padding: '4px 8px',
                          fontSize: '11.5px',
                          height: '28px',
                        }}
                      >
                        {Array.from({ length: 28 }, (_, i) => i + 1).map(
                          (dayNum) => (
                            <option key={dayNum} value={dayNum}>
                              Day {dayNum} of Month
                            </option>
                          )
                        )}
                      </select>
                    ) : null}

                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '11.5px',
                        color: 'var(--vs-ink-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={watchdogAlertsEnabled}
                        onChange={(e) =>
                          setWatchdogAlertsEnabled(e.target.checked)
                        }
                      />
                      Alert on new regressions only
                    </label>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <StatusBadge tone="neutral">
                      {formatDomainReportScheduleLabel(
                        activeDomain.brand_truth_sheet.report_schedule
                      ).toUpperCase()}
                    </StatusBadge>
                    <button
                      type="button"
                      disabled={savingReportSchedule}
                      onClick={() => void handleSaveReportSchedule()}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                    >
                      {savingReportSchedule ? 'Saving...' : 'Save Schedule'}
                    </button>
                  </div>
                </div>

                <table className="vs-table">
                  <thead>
                    <tr>
                      <th>Engine</th>
                      <th>Rank</th>
                      <th>
                        {isGuided
                          ? 'What AI Says vs. Your Real Facts'
                          : 'Observed Answer / Hallucination Diff'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSnapshots.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          style={{
                            padding: '18px 16px',
                            fontSize: '13px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          No snapshots recorded for this engine filter yet. Click{' '}
                          <strong>↻ Re-Scan</strong> above or switch back to{' '}
                          <button
                            type="button"
                            onClick={() => setSelectedEngineFilter('all')}
                            style={{
                              border: 'none',
                              background: 'none',
                              padding: 0,
                              cursor: 'pointer',
                              textDecoration: 'underline',
                              fontWeight: 600,
                              color: 'var(--vs-ink)',
                            }}
                          >
                            All ({domainSnapshots.length})
                          </button>
                          .
                        </td>
                      </tr>
                    ) : null}
                    {visibleSnapshots.map((snap) => (
                      <tr key={snap.id}>
                        <td>
                          <div className="vs-mono" style={{ fontWeight: 600 }}>
                            {snap.ai_engine.toUpperCase()}
                          </div>
                          <div style={{ marginTop: '4px' }}>
                            <StatusBadge
                              tone={
                                snap.fanout_telemetry_type !== 'mock_fixture'
                                  ? 'pass'
                                  : 'neutral'
                              }
                            >
                              {snap.fanout_telemetry_type === 'observed_query'
                                ? isGuided
                                  ? 'LIVE SEARCH'
                                  : 'LIVE FANOUT'
                                : snap.fanout_telemetry_type ===
                                    'cited_source_only'
                                  ? 'LIVE CITED'
                                  : isGuided
                                    ? 'DEMO SAMPLE'
                                    : 'FIXTURE'}
                            </StatusBadge>
                          </div>
                        </td>
                        <td className="vs-mono">
                          {snap.brand_mentioned
                            ? `#${snap.citation_rank ?? 2}`
                            : 'OMITTED'}
                        </td>
                        <td>
                          <div style={{ fontSize: '13px', marginBottom: '6px' }}>
                            {snap.raw_answer_excerpt}
                          </div>
                          {(snap.hallucination_details ?? []).map((h, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: '8px 10px',
                                background: 'var(--vs-crit-bg)',
                                border: '1px solid var(--vs-crit-border)',
                                borderRadius: '5px',
                                fontSize: '12px',
                                color: 'var(--vs-crit-fg)',
                                marginTop: '4px',
                              }}
                            >
                              <strong>
                                {isGuided
                                  ? `WRONG AI CLAIM (${h.category}):`
                                  : `HALLUCINATION (${h.category}):`}
                              </strong>{' '}
                              &ldquo;{h.claim_text}&rdquo;
                              <div style={{ color: 'var(--vs-ink)', marginTop: '2px' }}>
                                <strong>Verified Truth:</strong> {h.verified_truth}
                              </div>
                            </div>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <form
                id="vs-brand-truth-form"
                onSubmit={handleVerifyTruthSheet}
                className="vs-card"
                style={{ padding: '16px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <strong style={{ fontSize: '13.5px' }}>
                    {isGuided ? 'Your Real Business Facts' : 'Brand Truth Sheet'}
                  </strong>
                  <StatusBadge
                    tone={
                      activeDomain.brand_truth_sheet.is_user_verified
                        ? 'pass'
                        : 'warn'
                    }
                  >
                    {activeDomain.brand_truth_sheet.is_user_verified
                      ? 'USER VERIFIED'
                      : 'AUTO-DRAFTED'}
                  </StatusBadge>
                </div>

                <label style={{ fontSize: '12px', fontWeight: 600 }}>
                  {isGuided ? 'What You Sell (1–2 sentences)' : 'Core Offering'}
                </label>
                <textarea
                  rows={2}
                  value={coreOffering}
                  onChange={(e) => setCoreOffering(e.target.value)}
                  className="vs-input"
                  style={{ marginBottom: '10px', fontFamily: 'var(--vs-sans)' }}
                />

                <label style={{ fontSize: '12px', fontWeight: 600 }}>
                  {isGuided ? 'Your Real Prices' : 'Verified Pricing Summary'}
                </label>
                <input
                  type="text"
                  value={pricingSummary}
                  onChange={(e) => setPricingSummary(e.target.value)}
                  className="vs-input"
                  style={{ marginBottom: '10px', fontFamily: 'var(--vs-sans)' }}
                />

                <label style={{ fontSize: '12px', fontWeight: 600 }}>
                  {isGuided
                    ? 'Shipping Rules or Service Area'
                    : 'Shipping / Local Service Radius'}
                </label>
                <input
                  type="text"
                  value={shippingSummary}
                  onChange={(e) => setShippingSummary(e.target.value)}
                  className="vs-input"
                  style={{ marginBottom: '10px', fontFamily: 'var(--vs-sans)' }}
                />

                <label style={{ fontSize: '12px', fontWeight: 600 }}>
                  {isGuided
                    ? 'Things You Do NOT Offer (1 per line)'
                    : 'False Claims / Exclusions to Flag (1 per line)'}
                </label>
                <textarea
                  rows={3}
                  value={exclusionsText}
                  onChange={(e) => setExclusionsText(e.target.value)}
                  className="vs-input"
                  style={{ marginBottom: '12px', fontFamily: 'var(--vs-sans)' }}
                />

                <button
                  type="submit"
                  disabled={savingTruth}
                  className="vs-btn"
                  style={{ width: '100%' }}
                >
                  {savingTruth
                    ? 'Updating Website Fixes...'
                    : isGuided
                      ? 'Save Facts & Update Website Fixes'
                      : 'Verify Truth & Regenerate Fixes'}
                </button>
              </form>
            </div>

            {lastAlertPreview ? (
              <div style={{ marginBottom: '22px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                  }}
                >
                  <span
                    className="vs-mono"
                    style={{ fontSize: '12px', color: 'var(--vs-ink-secondary)' }}
                  >
                    {lastAlertPreview.kind === 'weekly_digest'
                      ? lastAlertPreview.isWhiteLabel
                        ? 'WHITE-LABEL WEEKLY CLIENT DIGEST'
                        : 'WEEKLY EXECUTIVE DIGEST ARTIFACT'
                      : 'WATCHDOG ALERT ARTIFACT'}{' '}
                    (
                    {lastAlertPreview.mode === 'live_resend'
                      ? 'SENT VIA RESEND'
                      : 'DRY-RUN PREVIEW'}{' '}
                    → {lastAlertPreview.recipientEmail})
                  </span>
                  <div style={{ display: 'inline-flex', gap: '6px' }}>
                    {lastAlertPreview.html ? (
                      <button
                        type="button"
                        onClick={handleDownloadDigestHtml}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11.5px' }}
                      >
                        ↓ HTML Email
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setLastAlertPreview(null)}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
                <CodeArtifactCard
                  title={lastAlertPreview.subject}
                  fileHint={`Recipient: ${lastAlertPreview.recipientEmail} · Mode: ${lastAlertPreview.mode}`}
                  code={lastAlertPreview.text}
                  qualityScore={lastAlertPreview.qualityScore}
                  qualityBreakdown={lastAlertPreview.qualityBreakdown}
                />
              </div>
            ) : null}
            </div>

            {/* Zone: AI Bot WAF Status, Crawler Readability & Dual Attribution */}
            <div id="vs-step1-crawlers" className="vs-console-zone">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 4 OF 4' : 'ZONE 04 · WAF, CRAWL & PIXEL TELEMETRY'}
                title={
                  isGuided
                    ? 'Can AI Bots Read Your Website? (+ Optional Visitor Tracker)'
                    : '5-Bot WAF Status, Non-JS Signal Density, Sub-Page Bot Inspector & Attribution'
                }
                howToUse={
                  isGuided
                    ? 'How to use: Green ALLOWED badges mean AI search bots can visit your site. The visitor tracker inside the bottom drawer is 100% optional (like Google Analytics).'
                    : 'Verifies robots.txt / WAF access for 5 AI crawlers, inspects non-JS DOM token streams on any route, and logs HMAC-verified bot hits and checkout conversions.'
                }
                badgeText={`BOT CRAWLS: ${totalBotCrawls}`}
                badgeTone={totalBotCrawls > 0 ? 'pass' : 'neutral'}
              />

            {/* Module 2: AI Bot WAF Status, Crawler Readability & Dual Attribution */}
            <div className="vs-card" style={{ padding: '16px', marginBottom: '18px' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '12px',
                }}
              >
                <strong style={{ fontSize: '13.5px' }}>
                  {isGuided
                    ? 'AI Bot Access, Crawler Readability & Dual Attribution'
                    : 'Module 2 — AI Bot WAF Check, HTML Signal Density & Dual Attribution'}
                </strong>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(
                    [
                      ['GPTBot', activeDomain.robots_ai_bot_status.GPTBot],
                      [
                        'OAI-SearchBot',
                        activeDomain.robots_ai_bot_status['OAI-SearchBot'],
                      ],
                      [
                        'PerplexityBot',
                        activeDomain.robots_ai_bot_status.PerplexityBot,
                      ],
                      ['ClaudeBot', activeDomain.robots_ai_bot_status.ClaudeBot],
                      [
                        'Google-Extended',
                        activeDomain.robots_ai_bot_status['Google-Extended'],
                      ],
                    ] as const
                  ).map(([bot, ok]) => (
                    <StatusBadge key={bot} tone={ok ? 'pass' : 'critical'}>
                      {`${bot}: ${ok ? 'ALLOWED' : '403 BLOCKED'}`}
                    </StatusBadge>
                  ))}
                  <StatusBadge tone={totalBotCrawls > 0 ? 'pass' : 'neutral'}>
                    {`BOT CRAWLS: ${totalBotCrawls}`}
                  </StatusBadge>
                </div>
              </div>

              {activeCrawlerReadability ? (
                <div
                  style={{
                    padding: '10px 14px',
                    marginBottom: '14px',
                    borderRadius: '6px',
                    border: '1px solid var(--vs-border)',
                    background: 'var(--vs-surface-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    fontSize: '12.5px',
                  }}
                >
                  <div>
                    <strong className="vs-mono" style={{ fontSize: '11.5px' }}>
                      RAW HTML CRAWLER READABILITY:
                    </strong>{' '}
                    <span style={{ color: 'var(--vs-ink-secondary)' }}>
                      {activeCrawlerReadability.summary}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <StatusBadge
                      tone={
                        activeCrawlerReadability.status === 'ssr_clean'
                          ? 'pass'
                          : activeCrawlerReadability.status === 'csr_js_trap'
                            ? 'critical'
                            : 'warn'
                      }
                    >
                      {activeCrawlerReadability.status
                        .replace(/_/g, ' ')
                        .toUpperCase()}
                    </StatusBadge>
                    <StatusBadge>
                      SIGNAL DENSITY: {activeCrawlerReadability.signalToHtmlPct}%
                    </StatusBadge>
                    <StatusBadge>
                      WORDS: {activeCrawlerReadability.visibleWordCount} · TOKENS: ~
                      {activeCrawlerReadability.estimatedTokens}
                    </StatusBadge>
                  </div>
                </div>
              ) : null}

              {/* Live Agent Crawl & AI Referral Event Ledger */}
              <div
                style={{
                  marginBottom: '16px',
                  border: '1px solid var(--vs-border)',
                  borderRadius: '6px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    padding: '10px 14px',
                    background: 'var(--vs-surface-subtle)',
                    borderBottom: '1px solid var(--vs-border)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div>
                    <span
                      className="vs-eyebrow"
                      style={{ color: 'var(--vs-ink)' }}
                    >
                      LIVE AGENT CRAWL &amp; REFERRAL LEDGER
                    </span>
                    <span
                      style={{
                        fontSize: '12px',
                        color: 'var(--vs-ink-muted)',
                        marginLeft: '8px',
                      }}
                    >
                      {`${domainAttribution.length} verified telemetry event(s)`}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <div
                      className="vs-pill-group"
                      role="group"
                      aria-label="Filter attribution ledger"
                    >
                      {(
                        [
                          {
                            id: 'all',
                            label: `All (${domainAttribution.length})`,
                          },
                          {
                            id: 'bot_crawls',
                            label: `Bot Crawls (${totalBotCrawls})`,
                          },
                          {
                            id: 'human_referrals',
                            label: `Visits & Sales (${
                              domainAttribution.length - totalBotCrawls
                            })`,
                          },
                        ] as const
                      ).map((pill) => {
                        const active = attributionEventFilter === pill.id;
                        return (
                          <button
                            key={pill.id}
                            type="button"
                            className="vs-pill-btn vs-pill-btn-sm"
                            data-active={active ? 'true' : 'false'}
                            onClick={() => setAttributionEventFilter(pill.id)}
                          >
                            {pill.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={verifyingTracker}
                      onClick={() => void handleVerifyLiveTracker()}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                      title="Inspect your live homepage HTML and recorded attribution ledger to verify whether the optional AI visitor pixel is installed"
                    >
                      {verifyingTracker
                        ? 'Checking Site...'
                        : '✓ Verify Tracker Live'}
                    </button>

                    <button
                      type="button"
                      disabled={sendingTestBotPing}
                      onClick={() => void handleSendTestBotPing()}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                      title="Send a signed HMAC test GPTBot crawl ping to verify your telemetry pipeline"
                    >
                      {sendingTestBotPing
                        ? 'Pinging...'
                        : '⚡ Send Test Bot Ping'}
                    </button>
                  </div>
                </div>

                {trackerVerifyResult ? (
                  <div
                    id="vs-tracker-verify-result"
                    style={{
                      margin: '10px 14px 12px 14px',
                      padding: '12px 14px',
                      borderRadius: '6px',
                      background:
                        trackerVerifyResult.overallStatus === 'verified_live'
                          ? 'var(--vs-pass-bg)'
                          : trackerVerifyResult.overallStatus ===
                              'token_mismatch'
                            ? 'var(--vs-crit-bg)'
                            : 'var(--vs-surface-warm)',
                      border: `1px solid ${
                        trackerVerifyResult.overallStatus === 'verified_live'
                          ? 'var(--vs-pass-border)'
                          : trackerVerifyResult.overallStatus ===
                              'token_mismatch'
                            ? 'var(--vs-crit-border)'
                            : 'var(--vs-border-strong)'
                      }`,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        marginBottom: '6px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <StatusBadge
                          tone={
                            trackerVerifyResult.overallStatus ===
                            'verified_live'
                              ? 'pass'
                              : trackerVerifyResult.overallStatus ===
                                    'token_mismatch' ||
                                  trackerVerifyResult.overallStatus ===
                                    'unreachable'
                                ? 'critical'
                                : 'warn'
                          }
                        >
                          {trackerVerifyResult.overallStatus === 'verified_live'
                            ? 'TRACKER VERIFIED LIVE'
                            : trackerVerifyResult.overallStatus ===
                                'telemetry_active_sandbox'
                              ? 'SANDBOX TELEMETRY ACTIVE'
                              : trackerVerifyResult.overallStatus ===
                                  'token_mismatch'
                                ? 'WRONG DOMAIN TOKEN'
                                : trackerVerifyResult.overallStatus ===
                                    'unreachable'
                                  ? 'SITE UNREACHABLE'
                                  : 'NOT PUBLISHED YET'}
                        </StatusBadge>
                        <span
                          className="vs-mono"
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          PLATFORM:{' '}
                          {trackerVerifyResult.detectedPlatformLabel.toUpperCase()}{' '}
                          · HTTP {trackerVerifyResult.httpStatus ?? 'ERR'}
                        </span>
                      </div>

                      {trackerVerifyResult.promptContent ? (
                        <button
                          type="button"
                          onClick={() => void handleCopyTrackerFollowUpPrompt()}
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        >
                          {copiedTrackerFollowUpPrompt
                            ? '✓ Tracker Prompt Copied'
                            : trackerVerifyResult.overallStatus ===
                                'token_mismatch'
                              ? 'Copy Token Fix Prompt'
                              : trackerVerifyResult.overallStatus ===
                                  'verified_live'
                                ? 'Copy Checkout Pixel Prompt'
                                : `Copy ${trackerVerifyResult.detectedPlatformLabel} Tracker Prompt`}
                        </button>
                      ) : null}
                    </div>

                    <div
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: 'var(--vs-ink)',
                        marginBottom: '4px',
                      }}
                    >
                      {trackerVerifyResult.statusHeadline}
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--vs-ink-secondary)',
                        lineHeight: 1.5,
                      }}
                    >
                      {trackerVerifyResult.cmsTroubleshootingHint}
                    </div>
                  </div>
                ) : null}

                {(() => {
                  const filteredEvents = domainAttribution.filter((ev) => {
                    if (attributionEventFilter === 'bot_crawls') {
                      return ev.event_type === 'ai_bot_crawl';
                    }
                    if (attributionEventFilter === 'human_referrals') {
                      return ev.event_type !== 'ai_bot_crawl';
                    }
                    return true;
                  });

                  if (filteredEvents.length === 0) {
                    return (
                      <div
                        style={{
                          padding: '14px',
                          fontSize: '12.5px',
                          color: 'var(--vs-ink-secondary)',
                        }}
                      >
                        No AI visitor or bot crawl events recorded yet. Open the
                        optional tracker drawer below if you want to measure
                        clicks from ChatGPT &amp; Perplexity, or click{' '}
                        <strong>⚡ Send Test Bot Ping</strong> to test live
                        ingestion.
                      </div>
                    );
                  }

                  return (
                    <div className="vs-table-wrap">
                      <table className="vs-table">
                        <thead>
                          <tr>
                            <th>Signal</th>
                            <th>Engine / Crawler</th>
                            <th>Target Path</th>
                            <th>Outcome / Revenue</th>
                            <th>Observed</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredEvents.slice(0, 10).map((ev) => (
                            <tr key={ev.id}>
                              <td>
                                <StatusBadge
                                  tone={
                                    ev.event_type === 'ai_referral_conversion'
                                      ? 'pass'
                                      : ev.event_type === 'ai_bot_crawl'
                                        ? 'neutral'
                                        : 'warn'
                                  }
                                >
                                  {ev.event_type === 'ai_bot_crawl'
                                    ? 'BOT CRAWL'
                                    : ev.event_type === 'ai_referral_conversion'
                                      ? 'CHECKOUT SALE'
                                      : 'AI REFERRAL'}
                                </StatusBadge>
                              </td>
                              <td
                                className="vs-mono"
                                style={{ fontSize: '12px', fontWeight: 600 }}
                              >
                                {ev.source_engine}
                              </td>
                              <td
                                className="vs-mono"
                                style={{
                                  fontSize: '12px',
                                  color: 'var(--vs-ink-secondary)',
                                }}
                              >
                                {ev.landing_path || '/'}
                              </td>
                              <td
                                className="vs-mono"
                                style={{ fontSize: '12px' }}
                              >
                                {ev.event_type === 'ai_referral_conversion' &&
                                typeof ev.conversion_value_usd === 'number'
                                  ? `$${ev.conversion_value_usd.toFixed(2)} USD`
                                  : ev.event_type === 'ai_bot_crawl'
                                    ? 'HMAC Verified'
                                    : 'Session Landed'}
                              </td>
                              <td
                                className="vs-mono"
                                style={{
                                  fontSize: '11.5px',
                                  color: 'var(--vs-ink-muted)',
                                }}
                              >
                                {ev.created_at.slice(0, 16).replace('T', ' ')}{' '}
                                UTC
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

              {/* M52 Progressive Disclosure: Optional Analytics Tracking Codes & Sub-Page Bot Inspector */}
              <details className="vs-disclosure" open={!isGuided}>
                <summary className="vs-disclosure-summary">
                  <div style={{ maxWidth: '780px' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        marginBottom: '2px',
                      }}
                    >
                      <strong style={{ fontSize: '13.5px' }}>
                        Optional: Website Visitor Tracking Codes &amp; Page Bot
                        Tester
                      </strong>
                      <StatusBadge>OPTIONAL ANALYTICS</StatusBadge>
                    </div>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--vs-ink-secondary)',
                      }}
                    >
                      What these codes are for: works like Google Analytics so
                      you can count visitors and sales coming from ChatGPT &amp;
                      Perplexity.{' '}
                      <strong style={{ color: 'var(--vs-ink)' }}>
                        You do NOT need these codes to fix your AI rankings
                      </strong>{' '}
                      (go to Step 02 for your 1-Click AI Fix Prompt).
                    </div>
                  </div>
                  <span className="vs-disclosure-pill">Tracking Codes</span>
                </summary>

                <div className="vs-disclosure-body">
                  {/* 1-Click AI Prompt to Install Analytics Tracker (No Manual Coding) */}
                  {analyticsInstallAiPrompt ? (
                    <div
                      style={{
                        marginBottom: '16px',
                        padding: '12px 14px',
                        borderRadius: '6px',
                        border: '1px solid var(--vs-border)',
                        background: 'var(--vs-surface-warm)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div style={{ maxWidth: '680px', fontSize: '12.5px' }}>
                        <strong style={{ color: 'var(--vs-ink)' }}>
                          Want to track ChatGPT &amp; Perplexity visitors without
                          touching code?
                        </strong>{' '}
                        <span style={{ color: 'var(--vs-ink-secondary)' }}>
                          Click the button on the right to copy an AI prompt,
                          then paste it into ChatGPT, Claude, Antigravity,
                          Cursor, or Shopify so your AI installs the tracker for
                          you.
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => void handleCopyAnalyticsInstallPrompt()}
                          className="vs-btn"
                          style={{ padding: '7px 13px', fontSize: '12px' }}
                        >
                          {copiedAnalyticsPrompt
                            ? '✓ Tracker AI Prompt Copied!'
                            : 'Copy AI Prompt to Install Tracker'}
                        </button>
                        <button
                          type="button"
                          disabled={verifyingTracker}
                          onClick={() => void handleVerifyLiveTracker()}
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '7px 12px', fontSize: '12px' }}
                        >
                          {verifyingTracker
                            ? 'Checking Site...'
                            : '✓ Verify Tracker Live'}
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '12px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--vs-ink-secondary)',
                      }}
                    >
                      {attributionTab === 'browser_pixel'
                        ? 'Code #1 (For Everyone): Counts human visitors and completed orders arriving from ChatGPT, Perplexity, Gemini, and Claude.'
                        : 'Code #2 (Developers Only): Server middleware snippet that logs raw GPTBot & PerplexityBot hits.'}
                    </span>
                    <div
                      role="group"
                      aria-label="Attribution snippet mode"
                      className="vs-pill-group"
                    >
                      <button
                        type="button"
                        className="vs-pill-btn vs-pill-btn-sm"
                        data-active={
                          attributionTab === 'browser_pixel' ? 'true' : 'false'
                        }
                        onClick={() => setAttributionTab('browser_pixel')}
                      >
                        Browser Revenue Pixel (10 Lines)
                      </button>
                      <button
                        type="button"
                        className="vs-pill-btn vs-pill-btn-sm"
                        data-active={
                          attributionTab === 'edge_crawler' ? 'true' : 'false'
                        }
                        onClick={() => setAttributionTab('edge_crawler')}
                      >
                        Edge AI Bot Crawl Logger
                      </button>
                    </div>
                  </div>

                  {attributionTab === 'browser_pixel' ? (
                    <>
                      <CodeArtifactCard
                        title={`10-Line Attribution Pixel (${activeDomain.brand_name})`}
                        plainSummary="What it does: Counts human visitors & leads sent by ChatGPT, Perplexity, Gemini, and Claude."
                        fileHint="Where it goes: Paste once before </head> in your site header (or use 'Copy AI Prompt to Install Tracker' above)"
                        code={pixelSnippet}
                      />

                      {shopifyCheckoutPixel ? (
                        <div style={{ marginTop: '14px' }}>
                          <CodeArtifactCard
                            title={`Shopify Customer Events Checkout Pixel (${activeDomain.brand_name})`}
                            plainSummary="What it does: Records exact dollar amounts of completed Shopify orders coming from AI search."
                            fileHint="Where it goes: Shopify Admin -> Settings -> Customer events -> Add custom pixel"
                            code={shopifyCheckoutPixel}
                          />
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <CodeArtifactCard
                      title={`Edge / Next.js Middleware AI Bot Crawl Logger (${activeDomain.brand_name})`}
                      plainSummary="What it does (Developers Only): Logs server-side crawls from GPTBot, OAI-SearchBot, PerplexityBot, and ClaudeBot."
                      fileHint="Where it goes: Next.js middleware.ts or Cloudflare Worker fetch() — skip if using WordPress/Wix/Webflow"
                      code={edgeCrawlerSnippet}
                    />
                  )}

                  {/* M88: 20-Page Read-Only Site Health, Broken Links & Dead Anchor Verifier */}
                  {(() => {
                    const persistedHealth =
                      activeDomain.crawl_health_summary &&
                      typeof (activeDomain.crawl_health_summary as { pagesScanned?: unknown })
                        .pagesScanned === 'number'
                        ? (activeDomain.crawl_health_summary as unknown as SiteHealthScanReport)
                        : null;
                    const activeHealth =
                      siteHealthByDomainId[activeDomain.id] ?? persistedHealth;

                    return (
                      <div
                        style={{
                          marginTop: '16px',
                          border: '1px solid var(--vs-border)',
                          borderRadius: '8px',
                          overflow: 'hidden',
                          background: 'var(--vs-surface)',
                        }}
                      >
                        <div
                          style={{
                            padding: '11px 14px',
                            background: 'var(--vs-surface-warm)',
                            borderBottom: activeHealth
                              ? '1px solid var(--vs-border)'
                              : undefined,
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                          }}
                        >
                          <div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '7px',
                                flexWrap: 'wrap',
                                marginBottom: '2px',
                              }}
                            >
                              <span
                                className="vs-eyebrow"
                                style={{ color: 'var(--vs-ink)' }}
                              >
                                20-PAGE SITE HEALTH, BROKEN LINKS &amp; ANCHOR CRAWLER
                              </span>
                              <StatusBadge
                                tone={
                                  activeHealth
                                    ? activeHealth.status === 'pass'
                                      ? 'pass'
                                      : activeHealth.status === 'warn'
                                        ? 'warn'
                                        : 'critical'
                                    : 'neutral'
                                }
                              >
                                {activeHealth
                                  ? `${activeHealth.status.toUpperCase()} · ${activeHealth.healthScore}/100`
                                  : 'UP TO 20 PAGES · 2 LINKS DEEP'}
                              </StatusBadge>
                            </div>
                            <div
                              style={{
                                fontSize: '12px',
                                color: 'var(--vs-ink-secondary)',
                              }}
                            >
                              Crawls internal pages on{' '}
                              <code className="vs-mono">{activeDomainHostname}</code>{' '}
                              (obeying <code className="vs-mono">/robots.txt</code>) to
                              flag HTTP <code className="vs-mono">4xx</code>/
                              <code className="vs-mono">5xx</code> routes, dead
                              links, missing <code className="vs-mono">#anchor</code>{' '}
                              targets, and thin non-JS commercial pages.
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={runningSiteHealth}
                            onClick={() => void handleRunWorkspaceSiteScan()}
                            className="vs-btn"
                            style={{ padding: '6px 13px', fontSize: '12px' }}
                          >
                            {runningSiteHealth
                              ? 'Crawling Up to 20 Pages...'
                              : activeHealth
                                ? '↻ Re-Run 20-Page Crawl'
                                : 'Run 20-Page Site Crawl →'}
                          </button>
                        </div>

                        {activeHealth ? (
                          <div style={{ padding: '12px 14px' }}>
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                marginBottom: '10px',
                              }}
                            >
                              <span
                                className="vs-mono"
                                style={{
                                  fontSize: '12px',
                                  color:
                                    activeHealth.status === 'pass'
                                      ? 'var(--vs-pass-fg)'
                                      : 'var(--vs-ink)',
                                }}
                              >
                                {activeHealth.compactCliSummary}
                              </span>
                              <span
                                className="vs-mono"
                                style={{
                                  fontSize: '11.5px',
                                  color: 'var(--vs-ink-muted)',
                                }}
                              >
                                {`${activeHealth.pagesScanned} pages · ${activeHealth.linksChecked} links · ${activeHealth.assetsChecked} assets`}
                              </span>
                            </div>

                            {activeHealth.findings.length > 0 ? (
                              <div
                                style={{
                                  display: 'grid',
                                  gap: '6px',
                                  marginBottom: '10px',
                                }}
                              >
                                {activeHealth.findings.slice(0, 6).map((f) => (
                                  <div
                                    key={f.handle}
                                    style={{
                                      padding: '8px 10px',
                                      borderRadius: '6px',
                                      background: 'var(--vs-terminal)',
                                      border: '1px solid var(--vs-border)',
                                      fontSize: '12px',
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      alignItems: 'baseline',
                                      gap: '8px',
                                    }}
                                  >
                                    <code
                                      className="vs-mono"
                                      style={{
                                        color:
                                          f.severity === 'critical'
                                            ? 'var(--vs-crit-fg)'
                                            : 'var(--vs-accent)',
                                        fontWeight: 700,
                                      }}
                                    >
                                      [{f.handle}]
                                    </code>
                                    <span>{f.summary}</span>
                                    <span style={{ color: 'var(--vs-ink-muted)' }}>
                                      — {f.fixHint}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : null}

                            {activeHealth.pages.length > 0 ? (
                              <div className="vs-table-wrap">
                                <table
                                  className="vs-table"
                                  style={{ fontSize: '12px' }}
                                >
                                  <thead>
                                    <tr>
                                      <th>Crawled Route</th>
                                      <th>HTTP</th>
                                      <th>Non-JS Words</th>
                                      <th>JSON-LD Types</th>
                                      <th>Latency</th>
                                    </tr>
                                  </thead>
                                  <tbody className="vs-mono">
                                    {activeHealth.pages.slice(0, 8).map((pg) => (
                                      <tr key={pg.url}>
                                        <td>{pg.path}</td>
                                        <td>
                                          <StatusBadge
                                            tone={
                                              pg.httpStatus && pg.httpStatus < 400
                                                ? 'pass'
                                                : 'critical'
                                            }
                                          >
                                            {pg.httpStatus ?? 'TIMEOUT'}
                                          </StatusBadge>
                                        </td>
                                        <td>{pg.visibleWordCount}</td>
                                        <td>
                                          {pg.jsonLdTypes.length > 0
                                            ? pg.jsonLdTypes.join(', ')
                                            : 'None'}
                                        </td>
                                        <td>{pg.durationMs}ms</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })()}

                  {/* M49: Live Sub-Page AI Bot Extraction Inspector (GPTBot & PerplexityBot View) */}
                  <div
                    style={{
                      marginTop: '16px',
                      border: '1px solid var(--vs-border)',
                      borderRadius: '6px',
                      overflow: 'hidden',
                      background: 'var(--vs-surface)',
                    }}
                  >
                    <div
                      style={{
                        padding: '11px 14px',
                        background: 'var(--vs-surface-warm)',
                        borderBottom: subPageReport
                          ? '1px solid var(--vs-border)'
                          : undefined,
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            flexWrap: 'wrap',
                            marginBottom: '2px',
                          }}
                        >
                          <span
                            className="vs-eyebrow"
                            style={{ color: 'var(--vs-ink)' }}
                          >
                            SUB-PAGE AI BOT EXTRACTION INSPECTOR
                          </span>
                          <StatusBadge>
                            GPTBOT &amp; PERPLEXITYBOT VIEW
                          </StatusBadge>
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          Test any sub-page on{' '}
                          <code className="vs-mono">{activeDomainHostname}</code>{' '}
                          (e.g. <code className="vs-mono">/pricing</code>,{' '}
                          <code className="vs-mono">/compare/...</code>) to see
                          the exact text and tables AI bots read.
                        </div>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleInspectSubPage();
                        }}
                        style={{
                          display: 'inline-flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        {(activeDomain.is_shopify
                          ? ['/collections/all', '/pages/ai-facts', '/agents.md']
                          : ['/pricing', '/about', '/agents.md']
                        ).map((quickPath) => (
                          <button
                            key={quickPath}
                            type="button"
                            disabled={inspectingSubPage}
                            onClick={() => void handleInspectSubPage(quickPath)}
                            className="vs-btn vs-btn-secondary"
                            style={{ padding: '4px 8px', fontSize: '11px' }}
                          >
                            {quickPath}
                          </button>
                        ))}
                        <input
                          type="text"
                          value={subPageInput}
                          onChange={(e) => setSubPageInput(e.target.value)}
                          placeholder="/pricing or /compare/..."
                          aria-label="Target path on tracked domain"
                          className="vs-input"
                          style={{
                            width: '185px',
                            padding: '5px 9px',
                            fontSize: '12px',
                            background: 'var(--vs-terminal)',
                          }}
                        />
                        <button
                          type="submit"
                          disabled={inspectingSubPage}
                          className="vs-btn"
                          style={{ padding: '5px 12px', fontSize: '12px' }}
                        >
                          {inspectingSubPage
                            ? 'Probing Route...'
                            : 'Inspect Bot View →'}
                        </button>
                      </form>
                    </div>

                    {subPageReport ? (
                      <div style={{ padding: '12px 14px' }}>
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            marginBottom: '10px',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <strong
                              className="vs-mono"
                              style={{ fontSize: '12.5px' }}
                            >
                              {subPageReport.targetUrl}
                            </strong>
                            <StatusBadge
                              tone={
                                subPageReport.pageReadinessScore >= 80
                                  ? 'pass'
                                  : subPageReport.pageReadinessScore >= 60
                                    ? 'warn'
                                    : 'critical'
                              }
                            >
                              {`READINESS: ${subPageReport.pageReadinessScore}/100`}
                            </StatusBadge>
                            <StatusBadge
                              tone={
                                subPageReport.gptBotAllowed ? 'pass' : 'critical'
                              }
                            >
                              {`GPTBot: ${subPageReport.gptBotStatus ?? 'ERR'}`}
                            </StatusBadge>
                            <StatusBadge
                              tone={
                                subPageReport.perplexityBotAllowed
                                  ? 'pass'
                                  : 'critical'
                              }
                            >
                              {`PerplexityBot: ${subPageReport.perplexityBotStatus ?? 'ERR'}`}
                            </StatusBadge>
                            <StatusBadge>
                              {`TABLES: ${subPageReport.tableCount} · WORDS: ${subPageReport.readability.visibleWordCount}`}
                            </StatusBadge>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              gap: '6px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => void handleCopySubPageAiPrompt()}
                              className="vs-btn"
                              style={{ padding: '5px 11px', fontSize: '11.5px' }}
                            >
                              {copiedSubPagePrompt
                                ? '✓ Route Prompt Copied!'
                                : 'Copy AI Prompt to Fix Route'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setShowSubPageRawStream((prev) => !prev)
                              }
                              className="vs-btn vs-btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '11.5px' }}
                            >
                              {showSubPageRawStream
                                ? 'Hide Bot Text Stream'
                                : 'View Bot Text Stream'}
                            </button>
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns:
                              'repeat(auto-fit, minmax(180px, 1fr))',
                            gap: '8px',
                          }}
                        >
                          {subPageReport.checks.map((chk) => (
                            <div
                              key={chk.id}
                              style={{
                                padding: '8px 10px',
                                borderRadius: '5px',
                                border: '1px solid var(--vs-border)',
                                background: 'var(--vs-surface-subtle)',
                                fontSize: '11.5px',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '4px',
                                  marginBottom: '3px',
                                }}
                              >
                                <strong>{chk.label}</strong>
                                <StatusBadge tone={chk.passed ? 'pass' : 'warn'}>
                                  {chk.passed ? 'PASS' : 'FIX'}
                                </StatusBadge>
                              </div>
                              <div style={{ color: 'var(--vs-ink-secondary)' }}>
                                {chk.detail}
                              </div>
                            </div>
                          ))}
                        </div>

                        {showSubPageRawStream ? (
                          <div style={{ marginTop: '12px' }}>
                            <CodeArtifactCard
                              title={`Non-JS Bot Extracted Stream (${subPageReport.pathname})`}
                              fileHint={`Literal DOM text extracted by GPTBot & PerplexityBot from ${subPageReport.targetUrl}`}
                              code={subPageReport.botExtractedPreview}
                            />
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              </details>
            </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'tab2_fixes' && activeDomain ? (
          <div>
            {isGuided ? (
              <div style={{ marginBottom: '16px' }}>
                <GuidedExplainerBanner
                  stepLabel="STEP 02 OF 03 · 1-CLICK PROMPT FOR YOUR AI (NO CODING NEEDED)"
                  title="Fastest way to fix your website: copy 1 Verisource prompt into your AI tool"
                  description="You do NOT need to copy-paste individual code files below. Simply pick your AI tool inside the first box, click 'Copy Prompt for My AI', paste it into ChatGPT, Claude, Antigravity, Cursor, or Shopify, and click '✓ Verify Live Fixes' when done."
                  glossary={[
                    {
                      term: '1-Click AI Prompt',
                      meaning: 'One ready-made prompt that installs every fix below automatically',
                    },
                    {
                      term: 'JSON-LD',
                      meaning: 'Hidden fact-sheet code AI & search engines read',
                    },
                    {
                      term: '/agents.md & /llms.txt',
                      meaning: 'Official business rulebook & directory for AI bots',
                    },
                  ]}
                />
              </div>
            ) : null}

            <ConsoleQuickJumpBar
              mode={uxMode}
              anchors={
                isGuided
                  ? [
                      { id: 'vs-step2-master-prompt', label: '1. 1-Click AI Fix Prompt' },
                      { id: 'vs-citation-page-studio', label: '2. Competitor Comparison Page' },
                      { id: 'vs-step2-raw-files', label: '3. Optional Raw Files & Shopping' },
                    ]
                  : [
                      { id: 'vs-step2-master-prompt', label: '01 · Master AI Prompt & Live Verify' },
                      { id: 'vs-citation-page-studio', label: '02 · Citation & vs. Rival Studio' },
                      { id: 'vs-step2-raw-files', label: '03 · Shopping Matrix & Raw Bundle' },
                    ]
              }
              rightHint={
                isGuided
                  ? 'Most owners only need Section 1 (~2 min)'
                  : '7-CMS auto-detection · 4-point HTTP verifier'
              }
            />

            <div id="vs-step2-master-prompt" className="vs-console-zone-first">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 1 OF 3 · START HERE' : 'ZONE 01 · MASTER REMEDIATION & LIVE VERIFIER'}
                title={
                  isGuided
                    ? 'Fix Your Website in 1 Click (Using Your Own AI or Drop-In Plugin)'
                    : '7-Platform Master Remediation Prompt & Closed-Loop HTTP Verifier'
                }
                howToUse={
                  isGuided
                    ? 'How to use: Pick your website builder below, click Copy Prompt for My AI, paste it into ChatGPT/Claude/Cursor (or grab our 1-file WordPress plugin on /connectors), then click ✓ Verify Live Fixes.'
                    : 'Auto-detects CMS platform, bundles syntax-validated JSON-LD + /agents.md + /llms.txt into one prompt, and probes all 4 live HTTP endpoints on verification.'
                }
                badgeText="PRIMARY FIX"
                badgeTone="pass"
              />

            {/* 1-Click AI Remediation Master Prompt (Claude · ChatGPT · Antigravity · Cursor) */}
            {aiRemediationMasterPrompt ? (
              <div
                className="vs-card"
                style={{
                  marginBottom: '20px',
                  overflow: 'hidden',
                  border: '1px solid var(--vs-ink)',
                }}
              >
                <div
                  style={{
                    padding: '16px 18px',
                    background: 'var(--vs-surface-warm)',
                    borderBottom: expandedAiFixPrompt
                      ? '1px solid var(--vs-border)'
                      : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div style={{ maxWidth: '720px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                          marginBottom: '4px',
                        }}
                      >
                        <span
                          className="vs-eyebrow"
                          style={{ color: 'var(--vs-ink)' }}
                        >
                          1-CLICK AI FIX PROMPT · CLAUDE · CHATGPT · ANTIGRAVITY · CURSOR
                        </span>
                        <StatusBadge tone="pass">
                          RECOMMENDED · NO CODING NEEDED
                        </StatusBadge>
                        <StatusBadge tone="pass">
                          SYNTAX &amp; TRUTH VERIFIED
                        </StatusBadge>
                      </div>
                      <strong
                        style={{
                          display: 'block',
                          fontSize: '15.5px',
                          marginBottom: '4px',
                        }}
                      >
                        {isGuided
                          ? `Start here: copy 1 prompt and let your AI fix ${activeDomain.brand_name} automatically`
                          : `Master Remediation Prompt for ${activeDomainHostname}`}
                      </strong>
                      <div
                        style={{
                          fontSize: '13px',
                          color: 'var(--vs-ink-secondary)',
                          lineHeight: 1.5,
                        }}
                      >
                        Verisource bundled every fix for{' '}
                        <code className="vs-mono">{activeDomainHostname}</code>{' '}
                        (bot access, page readability, your real prices, and
                        ready-to-publish <code className="vs-mono">JSON-LD</code> +{' '}
                        <code className="vs-mono">/agents.md</code> +{' '}
                        <code className="vs-mono">/llms.txt</code> files) into{' '}
                        <strong>one prompt</strong>. Paste it into whatever AI
                        tool you use—your AI either edits your site directly or
                        walks you through exact clicks.
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px',
                        alignItems: 'center',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => void handleCopyAiRemediationPrompt()}
                        className="vs-btn"
                        style={{ padding: '10px 18px', fontSize: '13px' }}
                      >
                        {copiedAiFixPrompt
                          ? '✓ Copied — Paste Into Your AI!'
                          : 'Copy Prompt for My AI'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleVerifyLiveFixes()}
                        disabled={verifyingFixes}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '9px 13px', fontSize: '12px' }}
                        title="Click after your AI publishes the changes to verify they are live"
                      >
                        {verifyingFixes
                          ? 'Checking Site...'
                          : '✓ Verify Live Fixes'}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadAiRemediationPrompt}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '9px 12px', fontSize: '12px' }}
                      >
                        ↓ Prompt (.md)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAiFixPrompt((prev) => !prev)
                        }
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '9px 12px', fontSize: '12px' }}
                      >
                        {expandedAiFixPrompt
                          ? 'Hide Prompt'
                          : 'Inspect Full Prompt'}
                      </button>
                    </div>
                  </div>

                  {isGuided ? (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(210px, 1fr))',
                        gap: '8px',
                        padding: '10px 12px',
                        borderRadius: '6px',
                        border: '1px solid var(--vs-border)',
                        background: 'var(--vs-surface)',
                        fontSize: '12px',
                        color: 'var(--vs-ink-secondary)',
                      }}
                    >
                      <div>
                        <strong style={{ color: 'var(--vs-ink)' }}>
                          ① Pick your AI tool below:
                        </strong>{' '}
                        Choose Coding Agent, ChatGPT / Claude Web (for
                        WordPress, Webflow, Wix), or Shopify.
                      </div>
                      <div>
                        <strong style={{ color: 'var(--vs-ink)' }}>
                          ② Paste into your AI:
                        </strong>{' '}
                        Click <strong>Copy Prompt for My AI</strong> above and
                        paste it into a new chat with your AI.
                      </div>
                      <div>
                        <strong style={{ color: 'var(--vs-ink)' }}>
                          ③ Confirm live uplift:
                        </strong>{' '}
                        Once published, click{' '}
                        <strong>✓ Verify Live Fixes</strong> to confirm your
                        higher AI Visibility Score.
                      </div>
                    </div>
                  ) : null}

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span
                      className="vs-mono"
                      style={{
                        fontSize: '11px',
                        color: 'var(--vs-ink-muted)',
                      }}
                    >
                      SITE BUILDER / AI TOOL:
                    </span>
                    {activeDomain &&
                    (detectedPlatformByDomainId[activeDomain.id] ||
                      activeDomain.is_shopify) ? (
                      <StatusBadge tone="pass">
                        {`AUTO-DETECTED: ${getWebsitePlatformMeta(
                          detectedPlatformByDomainId[activeDomain.id] ??
                            'shopify'
                        ).displayName.toUpperCase()}`}
                      </StatusBadge>
                    ) : null}
                    <div
                      role="group"
                      aria-label="Target AI environment"
                      className="vs-pill-group"
                    >
                      {(
                        [
                          {
                            id: 'coding_agent',
                            label:
                              'Coding Agent (Antigravity · Claude · Cursor)',
                          },
                          {
                            id: 'wordpress_cms',
                            label: 'WordPress (WPCode · Yoast)',
                          },
                          {
                            id: 'webflow_cms',
                            label: 'Webflow',
                          },
                          {
                            id: 'wix_squarespace_framer',
                            label: 'Wix · Squarespace · Framer',
                          },
                          {
                            id: 'shopify_liquid',
                            label: 'Shopify Theme (Liquid)',
                          },
                          {
                            id: 'chat_assistant',
                            label: 'ChatGPT / Claude Web (CMS & No-Code)',
                          },
                        ] as const
                      ).map((opt) => {
                        const active = aiPromptTargetEnv === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className="vs-pill-btn vs-pill-btn-sm"
                            data-active={active ? 'true' : 'false'}
                            onClick={() => setAiPromptTargetEnv(opt.id)}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {expandedAiFixPrompt ? (
                  <div style={{ padding: '14px 18px', background: 'var(--vs-surface)' }}>
                    <CodeArtifactCard
                      title={`Master AI Remediation Prompt (${activeDomain.brand_name})`}
                      fileHint="Paste directly into Antigravity, Claude Code, ChatGPT, Cursor, Windsurf, or Lovable"
                      code={aiRemediationMasterPrompt.content}
                      qualityScore={aiRemediationMasterPrompt.score}
                      qualityBreakdown={aiRemediationMasterPrompt.breakdown}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* M61: Instant Top-of-Step-02 Live Fix Verification Scorecard & Follow-Up AI Prompt */}
            {activeFixVerification && followUpVerificationBundle ? (
              <div
                id="vs-live-verification-result"
                className="vs-card"
                style={{
                  overflow: 'hidden',
                  marginBottom: '20px',
                  border: followUpVerificationBundle.allVerified
                    ? '1.5px solid var(--vs-pass-border)'
                    : '1.5px solid var(--vs-ink)',
                }}
              >
                <div
                  style={{
                    padding: '12px 18px',
                    borderBottom: '1px solid var(--vs-border)',
                    background: followUpVerificationBundle.allVerified
                      ? 'var(--vs-pass-bg)'
                      : 'var(--vs-surface-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <strong style={{ fontSize: '13.5px' }}>
                      Live Fix Deployment Check — {activeFixVerification.hostname}
                    </strong>
                    <StatusBadge
                      tone={
                        followUpVerificationBundle.allVerified ? 'pass' : 'warn'
                      }
                    >
                      {followUpVerificationBundle.allVerified
                        ? '4/4 VERIFIED LIVE'
                        : `${followUpVerificationBundle.liveCount}/4 LIVE · ${followUpVerificationBundle.remainingCount} STILL NEEDED`}
                    </StatusBadge>
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {activeScoreDelta ? (
                      <StatusBadge
                        tone={
                          activeScoreDelta.visibilityDelta > 0
                            ? 'pass'
                            : 'neutral'
                        }
                      >
                        SCORE IMPACT: {activeScoreDelta.previousVisibilityScore}{' '}
                        → {activeScoreDelta.currentVisibilityScore} (
                        {activeScoreDelta.visibilityDelta >= 0
                          ? `+${activeScoreDelta.visibilityDelta}`
                          : activeScoreDelta.visibilityDelta}{' '}
                        PTS)
                      </StatusBadge>
                    ) : null}
                    <span
                      className="vs-mono"
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--vs-ink-muted)',
                      }}
                    >
                      Checked{' '}
                      {new Date(
                        activeFixVerification.checkedAt
                      ).toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                <div className="vs-ledger-strip-4">
                  {followUpVerificationBundle.checkGuidance.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: '13px 15px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '6px',
                            marginBottom: '6px',
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 600,
                              fontSize: '12.5px',
                              color: 'var(--vs-ink)',
                            }}
                          >
                            {item.label}
                          </span>
                          <StatusBadge tone={item.live ? 'pass' : 'warn'}>
                            {item.live ? 'LIVE' : 'STILL NEEDED'}
                          </StatusBadge>
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: 'var(--vs-ink-secondary)',
                            lineHeight: 1.45,
                          }}
                        >
                          {item.statusDetail}
                        </div>
                      </div>
                      {!item.live ? (
                        <div
                          style={{
                            padding: '8px 10px',
                            borderRadius: '5px',
                            background: 'var(--vs-surface-warm)',
                            border: '1px solid var(--vs-border)',
                            fontSize: '11.5px',
                            color: 'var(--vs-ink)',
                            lineHeight: 1.45,
                          }}
                        >
                          <strong>How to finish:</strong> {item.troubleshootingTip}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    padding: '13px 18px',
                    borderTop: '1px solid var(--vs-border)',
                    background: 'var(--vs-surface)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  {followUpVerificationBundle.allVerified ? (
                    <>
                      <div
                        style={{
                          maxWidth: '640px',
                          fontSize: '13px',
                          color: 'var(--vs-ink-secondary)',
                          lineHeight: 1.5,
                        }}
                      >
                        <strong style={{ color: 'var(--vs-ink)' }}>
                          All 4 core AI files are live on{' '}
                          {activeFixVerification.hostname}!
                        </strong>{' '}
                        ChatGPT, Gemini, and Perplexity can crawl your site and
                        read your verified <code className="vs-mono">JSON-LD</code>,{' '}
                        <code className="vs-mono">/llms.txt</code>, and{' '}
                        <code className="vs-mono">/agents.md</code> facts. Next
                        win: publish a structured comparison page to capture
                        buyer shortlists.
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <button
                          type="button"
                          onClick={handleJumpToComparisonStudio}
                          className="vs-btn"
                          style={{ padding: '9px 15px', fontSize: '12.5px' }}
                        >
                          {`Next Win: Build ${activeDomain.brand_name} vs. ${effectiveRivalForStudio} Page →`}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('tab3_offsite');
                            if (typeof window !== 'undefined') {
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          }}
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '9px 13px', fontSize: '12px' }}
                        >
                          Open Step 03 Off-Site Sources →
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div
                        style={{
                          maxWidth: '640px',
                          fontSize: '12.5px',
                          color: 'var(--vs-ink-secondary)',
                          lineHeight: 1.5,
                        }}
                      >
                        <strong style={{ color: 'var(--vs-ink)' }}>
                          {followUpVerificationBundle.remainingCount} of 4 checks
                          still need publishing or cache clearing.
                        </strong>{' '}
                        Copy this targeted follow-up prompt—it tells your AI to
                        keep your {followUpVerificationBundle.liveCount}/4
                        working checks untouched and finish only what is still
                        missing.
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyFollowUpVerificationPrompt()
                          }
                          className="vs-btn"
                          style={{ padding: '9px 15px', fontSize: '12.5px' }}
                        >
                          {copiedFollowUpPrompt
                            ? '✓ Follow-Up Prompt Copied — Paste Into Your AI!'
                            : 'Copy Follow-Up Prompt for Remaining Fixes'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedFollowUpPrompt((prev) => !prev)
                          }
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '8px 12px', fontSize: '12px' }}
                        >
                          {expandedFollowUpPrompt
                            ? 'Hide Follow-Up Prompt'
                            : 'Inspect Follow-Up Prompt'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleVerifyLiveFixes()}
                          disabled={verifyingFixes}
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '8px 12px', fontSize: '12px' }}
                        >
                          {verifyingFixes ? 'Checking...' : '↻ Check Again'}
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {expandedFollowUpPrompt &&
                !followUpVerificationBundle.allVerified ? (
                  <div
                    style={{
                      padding: '14px 18px',
                      borderTop: '1px solid var(--vs-border)',
                      background: 'var(--vs-surface)',
                    }}
                  >
                    <CodeArtifactCard
                      title={`Targeted Follow-Up AI Fix Prompt (${followUpVerificationBundle.remainingCount} Remaining Check${
                        followUpVerificationBundle.remainingCount === 1
                          ? ''
                          : 's'
                      })`}
                      fileHint="Paste into the same AI chat (Claude, ChatGPT, Antigravity, Cursor, or Shopify) to finish only the remaining items"
                      code={followUpVerificationBundle.prompt.content}
                      qualityScore={followUpVerificationBundle.prompt.score}
                      qualityBreakdown={
                        followUpVerificationBundle.prompt.breakdown
                      }
                    />
                  </div>
                ) : null}
              </div>
            ) : null}
            </div>

            {/* Zone 02: M48 AI Citation & Rival Comparison Page Studio */}
            <div className="vs-console-zone">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 2 OF 3 · WIN BUYER COMPARISONS' : 'ZONE 02 · CITATION & COMPARISON STUDIO'}
                title={
                  isGuided
                    ? 'Publish a “You vs. Competitor” or Buyer Guide Page'
                    : 'Brand-Truth-Locked Comparison & Answer-First Route Generator'
                }
                howToUse={
                  isGuided
                    ? 'How to use: After finishing Section 1, pick a competitor name below and click Copy AI Prompt to Create Page so ChatGPT & Perplexity cite your comparison table.'
                    : 'Synthesizes semantic <table> feature matrices and FAQPage JSON-LD locked to your Brand Truth Sheet, plus live route verification.'
                }
                badgeText="SHORTLIST CAPTURE"
              />

            {/* M48: AI Citation & Rival Comparison Page Studio */}
            {activeCitationPageBundle ? (
              <div
                id="vs-citation-page-studio"
                className="vs-card"
                style={{
                  overflow: 'hidden',
                  marginBottom: '20px',
                }}
              >
                <div
                  style={{
                    padding: '14px 18px',
                    background: 'var(--vs-surface-subtle)',
                    borderBottom: expandedCitationPageStudio
                      ? '1px solid var(--vs-border)'
                      : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div style={{ maxWidth: '720px' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                          marginBottom: '4px',
                        }}
                      >
                        <span
                          className="vs-eyebrow"
                          style={{ color: 'var(--vs-ink)' }}
                        >
                          AI CITATION &amp; RIVAL COMPARISON PAGE STUDIO
                        </span>
                        <StatusBadge tone="pass">BRAND TRUTH LOCKED</StatusBadge>
                        <StatusBadge>
                          {`ROUTE: ${activeCitationPageBundle.suggestedPath}`}
                        </StatusBadge>
                      </div>
                      <strong
                        style={{
                          display: 'block',
                          fontSize: '15px',
                          marginBottom: '4px',
                        }}
                      >
                        {isGuided
                          ? `Win buyer comparisons and uncited prompts with a structured Answer Page`
                          : activeCitationPageBundle.pageTitle}
                      </strong>
                      <div
                        style={{
                          fontSize: '13px',
                          color: 'var(--vs-ink-secondary)',
                          lineHeight: 1.5,
                        }}
                      >
                        ChatGPT and Perplexity cite structured{' '}
                        <code className="vs-mono">&lt;table&gt;</code>{' '}
                        comparisons and Answer-First buyer guides on commercial
                        shortlists. Generate a truth-locked{' '}
                        <strong>{activeDomain.brand_name} vs. Competitor</strong>{' '}
                        or <strong>Buyer Guide</strong> page—or copy one prompt so
                        your AI builds the route automatically.
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px',
                        alignItems: 'center',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => void handleCopyCitationPageAiPrompt()}
                        className="vs-btn"
                        style={{ padding: '8px 14px', fontSize: '12.5px' }}
                      >
                        {copiedCitationPagePrompt
                          ? '✓ AI Page Prompt Copied!'
                          : 'Copy AI Prompt to Build Page'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleVerifyCitationStudioPage()}
                        disabled={verifyingStudioPage}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '8px 13px', fontSize: '12px' }}
                        title="Check whether your published comparison or buyer-guide route is live and readable by GPTBot & PerplexityBot"
                      >
                        {verifyingStudioPage
                          ? 'Checking Page...'
                          : '✓ Verify Page Live'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyCitationPageMarkdown()}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '8px 12px', fontSize: '12px' }}
                      >
                        {copiedCitationPageMd
                          ? '✓ Page Copied'
                          : 'Copy Page + Schema'}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadCitationPageMarkdown}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '8px 12px', fontSize: '12px' }}
                      >
                        ↓ Page (.md)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCitationPageStudio((prev) => !prev)
                        }
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '8px 12px', fontSize: '12px' }}
                      >
                        {expandedCitationPageStudio
                          ? 'Hide Preview'
                          : 'Inspect Page & Schema'}
                      </button>
                    </div>
                  </div>

                  {/* Blueprint Selector + Rival / Prompt Input Row */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div
                      role="group"
                      aria-label="Citation page blueprint"
                      className="vs-pill-group"
                    >
                      {(
                        [
                          {
                            id: 'vs_competitor',
                            label: `${activeDomain.brand_name} vs. Competitor`,
                          },
                          {
                            id: 'buyer_guide',
                            label: 'Buyer Guide (Win Prompt)',
                          },
                          {
                            id: 'pricing_truth',
                            label: 'Pricing & Policy Reference',
                          },
                        ] as const
                      ).map((bp) => {
                        const active = citationBlueprintType === bp.id;
                        return (
                          <button
                            key={bp.id}
                            type="button"
                            className="vs-pill-btn vs-pill-btn-sm"
                            data-active={active ? 'true' : 'false'}
                            onClick={() => {
                              setCitationBlueprintType(bp.id);
                              setStudioPageInspection(null);
                              setStudioCustomVerifyPath('');
                            }}
                          >
                            {bp.label}
                          </button>
                        );
                      })}
                    </div>

                    {citationBlueprintType === 'vs_competitor' ? (
                      <div className="vs-pill-group">
                        <span
                          className="vs-mono"
                          style={{
                            fontSize: '11px',
                            color: 'var(--vs-ink-muted)',
                          }}
                        >
                          COMPARE AGAINST:
                        </span>
                        {detectedRivalNames.slice(0, 3).map((rival) => {
                          const isSelected =
                            effectiveRivalForStudio.toLowerCase() ===
                            rival.toLowerCase();
                          return (
                            <button
                              key={rival}
                              type="button"
                              className="vs-pill-btn vs-pill-btn-sm"
                              data-active={isSelected ? 'true' : 'false'}
                              onClick={() => {
                                setCustomCitationRival(rival);
                                setStudioPageInspection(null);
                                setStudioCustomVerifyPath('');
                              }}
                            >
                              {rival}
                            </button>
                          );
                        })}
                        <input
                          type="text"
                          value={customCitationRival}
                          onChange={(e) => {
                            setCustomCitationRival(e.target.value);
                            setStudioPageInspection(null);
                            setStudioCustomVerifyPath('');
                          }}
                          placeholder="Or type rival name..."
                          className="vs-input"
                          style={{
                            width: '175px',
                            padding: '4px 9px',
                            fontSize: '12px',
                            fontFamily: 'var(--vs-sans)',
                          }}
                        />
                      </div>
                    ) : citationBlueprintType === 'buyer_guide' ? (
                      <div
                        style={{
                          display: 'inline-flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '6px',
                          flex: '1 1 320px',
                          justifyContent: 'flex-end',
                        }}
                      >
                        <select
                          aria-label="Select tracked buyer prompt"
                          value={effectivePromptForStudio}
                          onChange={(e) => {
                            setCustomCitationPrompt(e.target.value);
                            setStudioPageInspection(null);
                            setStudioCustomVerifyPath('');
                          }}
                          className="vs-input"
                          style={{
                            width: 'auto',
                            maxWidth: '340px',
                            padding: '4px 9px',
                            fontSize: '12px',
                            fontFamily: 'var(--vs-sans)',
                          }}
                        >
                          {[
                            ...domainPrompts.map((p) => p.prompt_text),
                            ...suggestedBuyerPrompts
                              .slice(0, 4)
                              .map((s) => s.promptText),
                          ].map((txt) => (
                            <option key={txt} value={txt}>
                              {txt}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={customCitationPrompt}
                          onChange={(e) => {
                            setCustomCitationPrompt(e.target.value);
                            setStudioPageInspection(null);
                            setStudioCustomVerifyPath('');
                          }}
                          placeholder="Or type custom buyer question..."
                          className="vs-input"
                          style={{
                            width: '220px',
                            padding: '4px 9px',
                            fontSize: '12px',
                            fontFamily: 'var(--vs-sans)',
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* M62: Closed-Loop Published Comparison Page Live Verifier & 1-Click Rival Prompt Tracker */}
                {studioPageInspection && activeStudioVerification ? (
                  <div
                    style={{
                      borderTop: '1px solid var(--vs-border)',
                      background: 'var(--vs-surface)',
                    }}
                  >
                    <div
                      style={{
                        padding: '11px 18px',
                        borderBottom: '1px solid var(--vs-border)',
                        background: activeStudioVerification.allChecksPassed
                          ? 'var(--vs-pass-bg)'
                          : 'var(--vs-surface-warm)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <strong style={{ fontSize: '13px' }}>
                          {activeStudioVerification.statusHeadline}
                        </strong>
                        <StatusBadge
                          tone={
                            activeStudioVerification.allChecksPassed
                              ? 'pass'
                              : activeStudioVerification.isLiveHttp200
                                ? 'warn'
                                : 'critical'
                          }
                        >
                          {activeStudioVerification.allChecksPassed
                            ? '5/5 BOT CHECKS LIVE'
                            : `${activeStudioVerification.passedCount}/${activeStudioVerification.totalCount} LIVE · ${activeStudioVerification.pageReadinessScore}/100`}
                        </StatusBadge>
                      </div>

                      <div
                        style={{
                          display: 'inline-flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span
                          className="vs-mono"
                          style={{
                            fontSize: '11px',
                            color: 'var(--vs-ink-muted)',
                          }}
                        >
                          ROUTE TO VERIFY:
                        </span>
                        <input
                          type="text"
                          value={
                            studioCustomVerifyPath ||
                            activeCitationPageBundle.suggestedPath
                          }
                          onChange={(e) =>
                            setStudioCustomVerifyPath(e.target.value)
                          }
                          aria-label="Published comparison route path"
                          className="vs-input vs-mono"
                          style={{
                            width: '230px',
                            padding: '4px 8px',
                            fontSize: '11.5px',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => void handleVerifyCitationStudioPage()}
                          disabled={verifyingStudioPage}
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        >
                          {verifyingStudioPage
                            ? 'Checking...'
                            : '↻ Check Route'}
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(185px, 1fr))',
                        gap: '1px',
                        background: 'var(--vs-border)',
                        borderBottom: '1px solid var(--vs-border)',
                      }}
                    >
                      {studioPageInspection.checks.map((chk) => (
                        <div
                          key={chk.id}
                          style={{
                            padding: '11px 13px',
                            background: 'var(--vs-surface)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '5px',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '6px',
                            }}
                          >
                            <strong style={{ fontSize: '12px' }}>
                              {chk.label}
                            </strong>
                            <StatusBadge tone={chk.passed ? 'pass' : 'warn'}>
                              {chk.passed ? 'LIVE' : 'NEEDED'}
                            </StatusBadge>
                          </div>
                          <div
                            style={{
                              fontSize: '11.5px',
                              color: 'var(--vs-ink-secondary)',
                              lineHeight: 1.4,
                            }}
                          >
                            {chk.detail}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div
                      style={{
                        padding: '12px 18px',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div
                        style={{
                          maxWidth: '640px',
                          fontSize: '12.5px',
                          color: 'var(--vs-ink-secondary)',
                          lineHeight: 1.5,
                        }}
                      >
                        {activeStudioVerification.nextActionSummary}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        {activeStudioVerification.isLiveHttp200 ? (
                          domainPrompts.some(
                            (p) =>
                              p.prompt_text.trim().toLowerCase() ===
                              activeStudioVerification.recommendedPromptToTrack
                                .trim()
                                .toLowerCase()
                          ) ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('tab1_visibility');
                                if (typeof window !== 'undefined') {
                                  window.scrollTo({
                                    top: 0,
                                    behavior: 'smooth',
                                  });
                                }
                              }}
                              className="vs-btn"
                              style={{
                                padding: '8px 14px',
                                fontSize: '12px',
                              }}
                            >
                              ✓ Prompt Tracked — View Live AI Answers →
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={
                                scanningSuggestedPrompt ===
                                activeStudioVerification.recommendedPromptToTrack
                              }
                              onClick={() =>
                                void handleTrackSuggestedPrompt(
                                  activeStudioVerification.recommendedPromptToTrack,
                                  activeStudioVerification.recommendedPromptIntent
                                )
                              }
                              className="vs-btn"
                              style={{
                                padding: '8px 14px',
                                fontSize: '12px',
                              }}
                            >
                              {scanningSuggestedPrompt ===
                              activeStudioVerification.recommendedPromptToTrack
                                ? 'Scanning 3 AI Engines...'
                                : '+ Track Comparison Prompt Across 3 AI Engines →'}
                            </button>
                          )
                        ) : null}

                        {!activeStudioVerification.allChecksPassed ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyStudioFollowUpPrompt()
                              }
                              className={
                                activeStudioVerification.isLiveHttp200
                                  ? 'vs-btn vs-btn-secondary'
                                  : 'vs-btn'
                              }
                              style={{
                                padding: '8px 13px',
                                fontSize: '12px',
                              }}
                            >
                              {copiedStudioFollowUpPrompt
                                ? '✓ Page Follow-Up Prompt Copied!'
                                : 'Copy Follow-Up Prompt for This Page'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedStudioFollowUpPrompt((prev) => !prev)
                              }
                              className="vs-btn vs-btn-secondary"
                              style={{
                                padding: '8px 12px',
                                fontSize: '12px',
                              }}
                            >
                              {expandedStudioFollowUpPrompt
                                ? 'Hide Prompt'
                                : 'Inspect Follow-Up Prompt'}
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>

                    {expandedStudioFollowUpPrompt &&
                    !activeStudioVerification.allChecksPassed ? (
                      <div
                        style={{
                          padding: '0 18px 14px 18px',
                          background: 'var(--vs-surface)',
                        }}
                      >
                        <CodeArtifactCard
                          title={`Follow-Up Page Remediation Prompt (${studioPageInspection.pathname})`}
                          fileHint="Paste into Claude, ChatGPT, Antigravity, Cursor, or Shopify to finish this comparison route"
                          code={
                            activeStudioVerification.followUpPagePrompt.content
                          }
                          qualityScore={
                            activeStudioVerification.followUpPagePrompt.score
                          }
                          qualityBreakdown={
                            activeStudioVerification.followUpPagePrompt
                              .breakdown
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {expandedCitationPageStudio ? (
                  <div
                    style={{
                      padding: '14px 18px',
                      background: 'var(--vs-surface)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                    }}
                  >
                    <CodeArtifactCard
                      title={activeCitationPageBundle.pageTitle}
                      fileHint={`Publish at ${activeCitationPageBundle.canonicalUrl} (SSR HTML / Markdown)`}
                      code={activeCitationPageBundle.markdownPage.content}
                      qualityScore={activeCitationPageBundle.markdownPage.score}
                      qualityBreakdown={
                        activeCitationPageBundle.markdownPage.breakdown
                      }
                    />
                    <CodeArtifactCard
                      title={`Page-Specific FAQPage JSON-LD (${activeCitationPageBundle.suggestedPath})`}
                      fileHint={`Inject inside <script type="application/ld+json"> on ${activeCitationPageBundle.suggestedPath}`}
                      code={activeCitationPageBundle.faqJsonLd}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* M129: Hosted Brand Truth /mcp + W3C Chrome WebMCP (navigator.modelContext) Bridge */}
            {(() => {
              const brandMcpUrls = buildHostedBrandMcpUrls(
                activeDomain.domain_url
              );
              const brandEmbedSnippet = buildBrandHeadEmbedSnippet({
                domainInput: activeDomain.domain_url,
                brandName: activeDomain.brand_name,
              });
              const entitledForBrandMcp = isPlanEntitledForHostedBrandMcp(
                data.profile.plan_tier
              );

              const innerBody = (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <div
                    style={{
                      fontSize: '13px',
                      color: 'var(--vs-ink-secondary)',
                      lineHeight: 1.55,
                    }}
                  >
                    Exposes a hosted, read-only{' '}
                    <strong style={{ color: 'var(--vs-ink)' }}>
                      Streamable HTTP Brand /mcp Server
                    </strong>{' '}
                    (<code className="vs-mono">{brandMcpUrls.mcpEndpointUrl}</code>)
                    for cloud AI agents plus an edge-cached{' '}
                    <strong style={{ color: 'var(--vs-ink)' }}>
                      W3C Chrome WebMCP (<code className="vs-mono">navigator.modelContext</code>)
                    </strong>{' '}
                    script for in-browser AI assistants—synced automatically
                    from your Step 01 Brand Truth Sheet. Already included inside
                    your 1-Click AI Fix Prompt above.
                  </div>

                  {!entitledForBrandMcp ? (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: '6px',
                        border: '1px solid var(--vs-border)',
                        background: 'var(--vs-surface-subtle)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        fontSize: '12.5px',
                      }}
                    >
                      <span style={{ color: 'var(--vs-ink-secondary)' }}>
                        Hosted Brand <code className="vs-mono">/mcp</code> &amp;
                        Chrome <code className="vs-mono">WebMCP</code> hosting is
                        included on Starter ($49/mo), Pro ($99/mo), and Agency
                        ($249/mo).
                        {data.profile.plan_tier === 'tripwire_19'
                          ? ' Upgrade within 7 days to apply your full -$19 pass credit.'
                          : ''}
                      </span>
                      <Link
                        href="/pricing"
                        className="vs-btn vs-pill-btn"
                        style={{ padding: '7px 14px', fontSize: '12px' }}
                      >
                        Activate Hosted Brand /mcp →
                      </Link>
                    </div>
                  ) : null}

                  <CodeArtifactCard
                    title={`2-Line <head> Agent Bridge (${brandMcpUrls.hostname})`}
                    fileHint={`Paste inside <head> on https://${brandMcpUrls.hostname} (already included in your Step 02 1-Click AI Fix Prompt)`}
                    code={brandEmbedSnippet}
                  />

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div
                      className="vs-mono"
                      style={{ fontSize: '11.5px', color: 'var(--vs-ink-muted)' }}
                    >
                      4 Read-Only Brand Tools: get_verified_pricing_and_offers ·
                      verify_brand_claim · compare_with_competitor ·
                      get_official_faqs
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleVerifyBrandMcp()}
                      disabled={verifyingBrandMcp}
                      className="vs-btn vs-pill-btn"
                      style={{ padding: '8px 14px', fontSize: '12px' }}
                    >
                      {verifyingBrandMcp
                        ? 'Probing Edge /mcp & <head>...'
                        : '⚡ Verify Brand /mcp & WebMCP Live'}
                    </button>
                  </div>

                  {brandMcpVerifyResult ? (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: '6px',
                        border: '1px solid var(--vs-border)',
                        background:
                          brandMcpVerifyResult.edgeHandshakeOk &&
                          brandMcpVerifyResult.liveSiteEmbed.hasLinkRelMcp &&
                          brandMcpVerifyResult.liveSiteEmbed.hasWebMcpScript
                            ? 'var(--vs-pass-bg)'
                            : 'var(--vs-surface-subtle)',
                        fontSize: '12.5px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginBottom: '6px',
                        }}
                      >
                        <StatusBadge
                          tone={
                            brandMcpVerifyResult.edgeHandshakeOk
                              ? 'pass'
                              : 'warn'
                          }
                        >
                          EDGE /MCP:{' '}
                          {brandMcpVerifyResult.edgeHandshakeOk
                            ? `200 OK (${brandMcpVerifyResult.exposedTools.length} TOOLS)`
                            : `HTTP ${brandMcpVerifyResult.edgeHttpStatus}`}
                        </StatusBadge>
                        <StatusBadge
                          tone={
                            brandMcpVerifyResult.liveSiteEmbed.hasLinkRelMcp
                              ? 'pass'
                              : 'warn'
                          }
                        >
                          &lt;link rel=&quot;mcp&quot;&gt;:{' '}
                          {brandMcpVerifyResult.liveSiteEmbed.hasLinkRelMcp
                            ? 'LIVE IN <HEAD>'
                            : 'PENDING ON SITE'}
                        </StatusBadge>
                        <StatusBadge
                          tone={
                            brandMcpVerifyResult.liveSiteEmbed.hasWebMcpScript
                              ? 'pass'
                              : 'warn'
                          }
                        >
                          CHROME WEBMCP:{' '}
                          {brandMcpVerifyResult.liveSiteEmbed.hasWebMcpScript
                            ? 'LIVE IN <HEAD>'
                            : 'PENDING ON SITE'}
                        </StatusBadge>
                      </div>
                      <div style={{ color: 'var(--vs-ink)' }}>
                        {brandMcpVerifyResult.summaryMessage}
                      </div>
                    </div>
                  ) : null}
                </div>
              );

              return isGuided ? (
                <details
                  id="vs-hosted-brand-mcp-bridge"
                  className="vs-card"
                  style={{ marginBottom: '20px', overflow: 'hidden' }}
                >
                  <summary
                    style={{
                      padding: '14px 18px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      fontWeight: 600,
                    }}
                  >
                    <span>
                      Hosted Brand Truth <code className="vs-mono">/mcp</code>{' '}
                      &amp; Chrome <code className="vs-mono">WebMCP</code> Agent
                      Server ({brandMcpUrls.hostname})
                    </span>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <StatusBadge tone={entitledForBrandMcp ? 'pass' : 'warn'}>
                        {entitledForBrandMcp
                          ? 'STREAMABLE HTTP + WEBMCP READY'
                          : 'STARTER $49+ INFRASTRUCTURE'}
                      </StatusBadge>
                    </div>
                  </summary>
                  <div
                    style={{
                      padding: '0 18px 16px 18px',
                      borderTop: '1px solid var(--vs-border)',
                      paddingTop: '14px',
                    }}
                  >
                    {innerBody}
                  </div>
                </details>
              ) : (
                <div
                  id="vs-hosted-brand-mcp-bridge"
                  className="vs-card"
                  style={{ padding: '16px 18px', marginBottom: '20px' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '10px',
                    }}
                  >
                    <strong>
                      Hosted Brand Truth /mcp &amp; W3C Chrome WebMCP Server (
                      {brandMcpUrls.hostname})
                    </strong>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <StatusBadge tone={entitledForBrandMcp ? 'pass' : 'warn'}>
                        {entitledForBrandMcp
                          ? 'STREAMABLE HTTP /MCP ACTIVE'
                          : 'UPGRADE REQUIRED'}
                      </StatusBadge>
                      <StatusBadge tone="neutral">
                        NAVIGATOR.MODELCONTEXT
                      </StatusBadge>
                    </div>
                  </div>
                  {innerBody}
                </div>
              );
            })()}

            {/* Shopify Native Adapter Callout */}
            {activeDomain.is_shopify ? (
              <div
                className="vs-card"
                style={{
                  padding: '16px 18px',
                  marginBottom: '20px',
                  background: 'var(--vs-surface-warm)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginBottom: '8px',
                  }}
                >
                  <strong>
                    Shopify Native Storefront Adapter ({activeDomain.brand_name})
                  </strong>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <StatusBadge
                      tone={
                        activeDomain.shopify_mcp_status === 'ucp_active'
                          ? 'pass'
                          : 'warn'
                      }
                    >
                      MCP ENDPOINT:{' '}
                      {activeDomain.shopify_mcp_status === 'ucp_active'
                        ? '/api/ucp/mcp ACTIVE'
                        : activeDomain.shopify_mcp_status === 'legacy_mcp_active'
                          ? '/api/mcp LEGACY'
                          : 'UNAVAILABLE'}
                    </StatusBadge>
                    <StatusBadge
                      tone={
                        activeDomain.agents_md_status === 'custom_enriched'
                          ? 'pass'
                          : 'warn'
                      }
                    >
                      /agents.md: {activeDomain.agents_md_status.toUpperCase()}
                    </StatusBadge>
                  </div>
                </div>
                <div style={{ fontSize: '13px', color: 'var(--vs-ink-secondary)' }}>
                  <strong>Shopify Deployment Path:</strong> Save the Liquid
                  override below as{' '}
                  <code className="vs-mono">templates/agents.md.liquid</code> in
                  your Online Store theme, paste the{' '}
                  <code className="vs-mono">JSON-LD</code> block inside{' '}
                  <code className="vs-mono">layout/theme.liquid</code> before{' '}
                  <code className="vs-mono">&lt;/head&gt;</code>, and map{' '}
                  <code className="vs-mono">/llms.txt</code> via Shopify URL
                  Redirects or Cloudflare Worker edge route.
                </div>
              </div>
            ) : null}
            </div>

            {/* Zone 03: AI Shopping Readiness & Manual Raw Files */}
            <div id="vs-step2-raw-files" className="vs-console-zone">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 3 OF 3 · OPTIONAL DEVELOPER FILES' : 'ZONE 03 · SHOPPING MATRIX & RAW ARTIFACT BUNDLE'}
                title={
                  isGuided
                    ? 'AI Shopping Checklist & Individual Raw Code Files (Optional)'
                    : '5-Attribute Commerce Readiness Matrix & Syntax-Validated Raw Artifacts'
                }
                howToUse={
                  isGuided
                    ? 'How to use: Everything here is already inside your 1-Click AI Fix Prompt in Section 1. Only open the raw files drawer if a web developer wants to copy files manually.'
                    : 'Audits structured Offer, Fulfillment, Policy, Entity, and Protocol attributes and exposes individual validated JSON-LD, /agents.md, and /llms.txt payloads.'
                }
                badgeText={isGuided ? 'ALREADY IN SECTION 1' : `${domainFixes.length} ARTIFACTS`}
              />

            {/* AI Shopping & Offer Attribute Readiness Matrix */}
            {commerceReadiness ? (
              <div
                className="vs-card"
                style={{ overflow: 'hidden', marginBottom: '18px' }}
              >
                <div
                  style={{
                    padding: '10px 16px',
                    borderBottom: '1px solid var(--vs-border)',
                    background: 'var(--vs-surface-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div>
                    <span className="vs-eyebrow" style={{ color: 'var(--vs-ink)' }}>
                      AI SHOPPING &amp; OFFER ATTRIBUTE READINESS
                    </span>
                    <span
                      style={{
                        fontSize: '12px',
                        color: 'var(--vs-ink-muted)',
                        marginLeft: '8px',
                      }}
                    >
                      {isGuided
                        ? '5 structured fields ChatGPT Shopping & Perplexity check before recommending products or services'
                        : 'Structured offer, policy & entity completeness across live pages and generated Fix Bundle'}
                    </span>
                  </div>
                  <StatusBadge
                    tone={
                      commerceReadiness.readinessPct >= 80 ? 'pass' : 'warn'
                    }
                  >
                    {commerceReadiness.passedCount} /{' '}
                    {commerceReadiness.totalCount} LIVE (
                    {commerceReadiness.readinessPct}%)
                  </StatusBadge>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: '1px',
                    background: 'var(--vs-border)',
                  }}
                >
                  {commerceReadiness.attributes.map((attr) => (
                    <div
                      key={attr.id}
                      style={{
                        padding: '12px 14px',
                        background: 'var(--vs-surface)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '6px',
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '6px',
                            marginBottom: '5px',
                          }}
                        >
                          <strong style={{ fontSize: '12.5px' }}>
                            {attr.label}
                          </strong>
                          <StatusBadge
                            tone={
                              attr.liveOnSite
                                ? 'pass'
                                : attr.readyInBundle
                                  ? 'neutral'
                                  : 'warn'
                            }
                          >
                            {attr.liveOnSite
                              ? 'LIVE'
                              : attr.readyInBundle
                                ? 'IN BUNDLE'
                                : 'PENDING'}
                          </StatusBadge>
                        </div>
                        <div
                          style={{
                            fontSize: '11.5px',
                            color: 'var(--vs-ink-secondary)',
                            lineHeight: 1.4,
                          }}
                        >
                          {attr.detail}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div
              className="vs-card"
              style={{
                padding: '12px 16px',
                marginBottom: '18px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '3px',
                  }}
                >
                  <strong style={{ fontSize: '13.5px' }}>
                    Syntax-Validated Implementation Bundle ({domainFixes.length}{' '}
                    artifacts)
                  </strong>
                  {activeScoreDelta && activeScoreDelta.visibilityDelta > 0 ? (
                    <StatusBadge tone="pass">
                      BEFORE → AFTER: {activeScoreDelta.previousVisibilityScore} →{' '}
                      {activeScoreDelta.currentVisibilityScore} (+
                      {activeScoreDelta.visibilityDelta} PTS)
                    </StatusBadge>
                  ) : activeScoreDelta ? (
                    <StatusBadge tone="neutral">
                      VERIFIED: {activeScoreDelta.previousVisibilityScore} →{' '}
                      {activeScoreDelta.currentVisibilityScore} (
                      {activeScoreDelta.visibilityDelta >= 0
                        ? `+${activeScoreDelta.visibilityDelta}`
                        : activeScoreDelta.visibilityDelta}{' '}
                      PTS)
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="neutral">
                      BASELINE: {activeDomain.visibility_score}/100 ·{' '}
                      {appliedOnSiteFixesCount}/{onSiteDomainFixes.length} LIVE
                    </StatusBadge>
                  )}
                </div>
                <div
                  style={{ fontSize: '12px', color: 'var(--vs-ink-muted)' }}
                >
                  Single-file handoff for engineering or agency client delivery (
                  <code className="vs-mono">JSON-LD</code>,{' '}
                  <code className="vs-mono">/llms.txt</code>,{' '}
                  <code className="vs-mono">/agents.md</code>, and FAQ blocks).
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => void handleVerifyLiveFixes()}
                  disabled={verifyingFixes}
                  className="vs-btn vs-btn-secondary"
                  style={{ padding: '8px 14px', fontSize: '12.5px' }}
                >
                  {verifyingFixes ? 'Probing Live Site...' : '✓ Verify Live Fixes'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadFixBundle}
                  disabled={domainFixes.length === 0}
                  className="vs-btn"
                  style={{ padding: '8px 14px', fontSize: '12.5px' }}
                >
                  ↓ Download Full Fix Bundle (.md)
                </button>
              </div>
            </div>

            {/* M52 Progressive Disclosure: Explain & Collapse Raw Individual Code Files in Guided Mode */}
            <details className="vs-disclosure" open={!isGuided}>
              <summary className="vs-disclosure-summary">
                <div style={{ maxWidth: '800px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginBottom: '2px',
                    }}
                  >
                    <strong style={{ fontSize: '13.5px' }}>
                      Individual Raw Code Files ({domainFixes.length} files) —
                      Optional Manual Copy-Paste
                    </strong>
                    <StatusBadge>ALREADY IN YOUR AI PROMPT ABOVE</StatusBadge>
                  </div>
                  <div
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--vs-ink-secondary)',
                    }}
                  >
                    What these codes at the bottom are for: these are the exact{' '}
                    <code className="vs-mono">JSON-LD</code>,{' '}
                    <code className="vs-mono">/llms.txt</code>, and{' '}
                    <code className="vs-mono">/agents.md</code> files bundled
                    inside your <strong>1-Click AI Fix Prompt</strong> above.{' '}
                    <strong style={{ color: 'var(--vs-ink)' }}>
                      Only open this drawer if you or a web developer want to
                      copy-paste files manually without an AI tool.
                    </strong>
                  </div>
                </div>
                <span className="vs-disclosure-pill">Raw Code Files</span>
              </summary>

              <div className="vs-disclosure-body">
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '18px',
                  }}
                >
                  {domainFixes.map((fix) => (
                    <CodeArtifactCard
                      key={fix.id}
                      title={fix.title}
                      plainSummary={describeFixPlainly(fix.fix_type)}
                      fileHint={
                        isGuided
                          ? whereFixGoesPlainly(
                              fix.fix_type,
                              activeDomain.is_shopify
                            )
                          : `Fix Type: ${fix.fix_type}`
                      }
                      code={fix.content_payload}
                      statusBadge={
                        fix.fix_type === 'citation_outreach_brief'
                          ? {
                              label: 'OFF-SITE OUTREACH DRAFT',
                              tone: 'neutral',
                            }
                          : fix.is_applied
                            ? { label: 'LIVE ON SITE', tone: 'pass' }
                            : { label: 'READY TO PUBLISH', tone: 'neutral' }
                      }
                      qualityScore={Number(fix.natural_quality_score)}
                      qualityBreakdown={fix.quality_rubric_breakdown}
                    />
                  ))}
                </div>
              </div>
            </details>
            </div>
          </div>
        ) : null}

        {activeTab === 'tab3_offsite' ? (
          <div>
            {isGuided ? (
              <div style={{ marginBottom: '16px' }}>
                <GuidedExplainerBanner
                  stepLabel="STEP 03 OF 03 · COMPETITORS & CLIENT REPORTS"
                  title="See where competitors get recommended & share client links"
                  description="Add real questions buyers ask to uncover which blogs and Reddit threads AI trusts, or create a clean branded audit page to send to a prospect."
                  glossary={[
                    {
                      term: 'Competitor Sources',
                      meaning: 'Third-party articles & threads AI trusts',
                    },
                    {
                      term: 'White-Label Pitch URL',
                      meaning: 'Shareable client report with your logo & booking button',
                    },
                  ]}
                />
              </div>
            ) : null}

            <ConsoleQuickJumpBar
              mode={uxMode}
              anchors={
                isGuided
                  ? [
                      { id: 'vs-step3-citations', label: '1. Competitor Sources & Questions' },
                      { id: 'vs-step3-whitelabel', label: '2. Client Audit Links (Agencies)' },
                      { id: 'vs-mcp-connection-hub', label: '3. Connect AI Agents (/mcp)' },
                      { id: 'vs-subscriber-partner-hub', label: '4. Earn 25% Referral Credit' },
                    ]
                  : [
                      { id: 'vs-step3-citations', label: '01 · Rival X-Ray & Citation Gaps' },
                      { id: 'vs-step3-whitelabel', label: '02 · White-Label Pitch & Deal Alerts' },
                      { id: 'vs-mcp-connection-hub', label: '03 · Streamable HTTP /mcp Hub' },
                      { id: 'vs-subscriber-partner-hub', label: '04 · 25% Partner Engine' },
                    ]
              }
              rightHint={
                isGuided
                  ? '4 clear tools · use only the ones you need'
                  : 'Off-site authority, batch prospecting & /mcp'
              }
            />

            {activeDomain ? (
              <div id="vs-step3-citations" className="vs-console-zone-first">
                <ConsoleZoneHeader
                  zoneTag={isGuided ? 'SECTION 1 OF 4 · OFF-SITE CITATIONS' : 'ZONE 01 · RIVAL X-RAY, CITATION GAPS & FANOUTS'}
                  title={
                    isGuided
                      ? 'Where AI Finds Your Competitors (Reviews, Blogs & Buyer Questions)'
                      : 'Live Competitor HTTP X-Ray, Ranked Citation Gaps & Buyer Fanouts'
                  }
                  howToUse={
                    isGuided
                      ? 'How to use: Click Draft Pitch on any Citation Gap row below to get a polite outreach note to get your business added to trusted articles and directories.'
                      : 'Benchmarks rival domains side by side over live HTTP, ranks third-party citation gaps by engine frequency, and verifies live dofollow/mention placements.'
                  }
                  badgeText={`${citationGapCount} CITATION GAP(S)`}
                  badgeTone={citationGapCount > 0 ? 'warn' : 'pass'}
                />

            {/* M50: Live Competitor Domain Technical X-Ray (Collapsed in Guided Mode for calm layout; Open in Pro Mode) */}
            <details
              className="vs-disclosure"
              open={!isGuided || Boolean(rivalXrayReport)}
              style={{ marginBottom: '20px' }}
            >
              <summary className="vs-disclosure-summary">
                <div style={{ maxWidth: '760px' }}>
                  <strong style={{ fontSize: '13.5px', display: 'block', marginBottom: '2px' }}>
                    {isGuided
                      ? 'Optional: Compare Your Website Side-by-Side Against Any Competitor URL'
                      : 'Live Competitor Technical X-Ray — Side-by-Side HTTP & Schema Diff'}
                  </strong>
                  <span style={{ fontSize: '12.5px', color: 'var(--vs-ink-secondary)' }}>
                    {isGuided
                      ? 'Enter a competitor website to see why AI bots read their site more easily—and copy 1 prompt to overtake them.'
                      : 'Compares GPTBot access, non-JS token stream, JSON-LD graph types, /llms.txt, and /agents.md head to head.'}
                  </span>
                </div>
                <span className="vs-disclosure-pill">Competitor X-Ray</span>
              </summary>
              <div className="vs-disclosure-body" style={{ padding: '14px' }}>
            <div className="vs-card" style={{ overflow: 'hidden' }}>
              <div
                style={{
                  padding: '14px 16px',
                  background: 'var(--vs-surface-warm)',
                  borderBottom: rivalXrayReport
                    ? '1px solid var(--vs-border)'
                    : undefined,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ maxWidth: '640px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginBottom: '3px',
                    }}
                  >
                    <span
                      className="vs-eyebrow"
                      style={{ color: 'var(--vs-ink)' }}
                    >
                      LIVE COMPETITOR TECHNICAL X-RAY
                    </span>
                    <StatusBadge tone="pass">SIDE-BY-SIDE HTTP DIFF</StatusBadge>
                  </div>
                  <div
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--vs-ink-secondary)',
                      lineHeight: 1.5,
                    }}
                  >
                    Compare <code className="vs-mono">{activeDomainHostname}</code>{' '}
                    against any competitor domain across{' '}
                    <code className="vs-mono">GPTBot</code> access, non-JS token
                    density, <code className="vs-mono">JSON-LD</code> schema
                    types, <code className="vs-mono">/llms.txt</code>, and{' '}
                    <code className="vs-mono">/agents.md</code>.
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleRunCompetitorXray();
                  }}
                  style={{
                    display: 'inline-flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {rankedCitationSources
                    .filter((s) => s.sourceCategory === 'competitor_site')
                    .slice(0, 3)
                    .map((comp) => (
                      <button
                        key={comp.sourceHost}
                        type="button"
                        disabled={runningRivalXray}
                        onClick={() =>
                          void handleRunCompetitorXray(comp.sourceHost)
                        }
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '5px 9px', fontSize: '11.5px' }}
                      >
                        {comp.sourceHost}
                      </button>
                    ))}
                  <input
                    type="text"
                    value={rivalXrayInput}
                    onChange={(e) => setRivalXrayInput(e.target.value)}
                    placeholder="Enter rival domain (e.g. rival.com)"
                    aria-label="Competitor domain to benchmark"
                    className="vs-input"
                    style={{
                      width: '220px',
                      padding: '6px 10px',
                      fontSize: '12px',
                      background: 'var(--vs-terminal)',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={runningRivalXray}
                    className="vs-btn"
                    style={{ padding: '6px 13px', fontSize: '12px' }}
                  >
                    {runningRivalXray
                      ? 'Benchmarking...'
                      : 'X-Ray Competitor →'}
                  </button>
                </form>
              </div>

              {rivalXrayReport ? (
                <div style={{ padding: '14px 16px' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '12px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <strong style={{ fontSize: '14px' }}>
                        {rivalXrayReport.ownBrandName} (
                        <code className="vs-mono">
                          {rivalXrayReport.ownHostname}
                        </code>
                        ) vs. {rivalXrayReport.rivalBrandName} (
                        <code className="vs-mono">
                          {rivalXrayReport.rivalHostname}
                        </code>
                        )
                      </strong>
                      <StatusBadge
                        tone={
                          rivalXrayReport.scoreDelta >= 0 ? 'pass' : 'critical'
                        }
                      >
                        {rivalXrayReport.scoreDelta > 0
                          ? `LEADING BY +${rivalXrayReport.scoreDelta} PTS`
                          : rivalXrayReport.scoreDelta < 0
                            ? `TRAILING BY ${rivalXrayReport.scoreDelta} PTS`
                            : 'TIED TECHNICAL SCORE'}
                      </StatusBadge>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => void handleCopyOvertakePrompt()}
                        className="vs-btn"
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        {copiedOvertakePrompt
                          ? '✓ Overtake Prompt Copied!'
                          : `Copy AI Prompt to Overtake ${rivalXrayReport.rivalBrandName}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCitationBlueprintType('vs_competitor');
                          setCustomCitationRival(
                            rivalXrayReport.rivalBrandName
                          );
                          setExpandedCitationPageStudio(true);
                          setActiveTab('tab2_fixes');
                        }}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '6px 11px', fontSize: '12px' }}
                      >
                        {`Build vs. ${rivalXrayReport.rivalBrandName} Page →`}
                      </button>
                    </div>
                  </div>

                  <div className="vs-table-wrap">
                    <table className="vs-table">
                      <thead>
                        <tr>
                          <th>Technical GEO Signal</th>
                          <th>{rivalXrayReport.ownBrandName} (You)</th>
                          <th>{rivalXrayReport.rivalBrandName}</th>
                          <th style={{ textAlign: 'right' }}>Advantage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rivalXrayReport.dimensions.map((dim) => (
                          <tr key={dim.id}>
                            <td>
                              <strong>{dim.label}</strong>
                            </td>
                            <td className="vs-mono" style={{ fontSize: '12px' }}>
                              {dim.ownValue}
                            </td>
                            <td className="vs-mono" style={{ fontSize: '12px' }}>
                              {dim.rivalValue}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              {dim.winner === 'own' ? (
                                <StatusBadge tone="pass">YOU LEAD</StatusBadge>
                              ) : dim.winner === 'rival' ? (
                                <StatusBadge tone="critical">
                                  RIVAL LEADS
                                </StatusBadge>
                              ) : (
                                <StatusBadge>TIED</StatusBadge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
            </div>
              </div>
            </details>

            {/* Citation Gap Source Leaderboard */}
            <div className="vs-card vs-table-wrap" style={{ marginBottom: '20px' }}>
              <div
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--vs-border)',
                  background: 'var(--vs-surface-subtle)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div className="vs-eyebrow" style={{ color: 'var(--vs-ink)', marginBottom: '2px' }}>
                    CITATION GAP SOURCE LEADERBOARD
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--vs-ink-muted)' }}>
                    {isGuided
                      ? 'External articles and threads AI trusts — ranked so you know where to get listed first'
                      : 'Third-party domains ranked by engine citation frequency and brand omission priority'}
                  </div>
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    onClick={handleExportCitationGapPlaybook}
                    className="vs-btn vs-btn-secondary"
                    style={{ padding: '5px 10px', fontSize: '11.5px' }}
                    title="Export channel-specific Reddit, Directory, Competitor & Editorial playbooks as Markdown"
                  >
                    ↓ Export Citation Playbook (.md)
                  </button>
                  <div
                    className="vs-pill-group"
                    role="group"
                    aria-label="Filter citation sources"
                  >
                    {(
                      [
                        {
                          id: 'all',
                          label: `All Sources (${rankedCitationSources.length})`,
                        },
                        {
                          id: 'citation_gap',
                          label: `Citation Gaps (${citationGapCount})`,
                        },
                        {
                          id: 'co_cited_or_owned',
                          label: `Co-Cited / Owned (${
                            rankedCitationSources.length - citationGapCount
                          })`,
                        },
                      ] as const
                    ).map((pill) => {
                      const active = citationSourceFilter === pill.id;
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          className="vs-pill-btn vs-pill-btn-sm"
                          data-active={active ? 'true' : 'false'}
                          onClick={() => setCitationSourceFilter(pill.id)}
                        >
                          {pill.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* M66 Closed-Loop Off-Site Citation Mention Verifier */}
              <div
                style={{
                  padding: '10px 16px',
                  borderBottom: '1px solid var(--vs-border)',
                  background: 'var(--vs-surface-warm)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ fontSize: '12px', color: 'var(--vs-ink-secondary)' }}>
                  <strong style={{ color: 'var(--vs-ink)' }}>
                    Got listed in a roundup, directory, or community thread?
                  </strong>{' '}
                  Paste the URL (or click <strong>✓ Check Live</strong> on any row) to verify{' '}
                  <code className="vs-mono">GPTBot</code> &amp;{' '}
                  <code className="vs-mono">PerplexityBot</code> crawl access and your live citation link.
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <input
                    type="text"
                    value={citationVerifyUrlInput}
                    onChange={(e) => setCitationVerifyUrlInput(e.target.value)}
                    placeholder="https://g2.com/... or roundup URL"
                    className="vs-input vs-mono"
                    style={{
                      width: '260px',
                      maxWidth: '100%',
                      fontSize: '11.5px',
                      padding: '6px 10px',
                    }}
                  />
                  <button
                    type="button"
                    disabled={verifyingCitationUrl !== null}
                    onClick={() => void handleVerifyOffSiteCitation()}
                    className="vs-btn vs-btn-secondary"
                    style={{ padding: '6px 11px', fontSize: '11.5px' }}
                  >
                    {verifyingCitationUrl !== null
                      ? 'Checking URL...'
                      : '✓ Verify Mention Live'}
                  </button>
                </div>
              </div>

              {citationVerifyResult ? (
                <div
                  id="vs-citation-verify-result"
                  style={{
                    margin: '12px 16px',
                    padding: '12px 14px',
                    borderRadius: '6px',
                    background:
                      citationVerifyResult.overallStatus ===
                      'citation_live_linked'
                        ? 'var(--vs-pass-bg)'
                        : citationVerifyResult.overallStatus ===
                            'bot_blocked_or_unreachable'
                          ? 'var(--vs-crit-bg)'
                          : 'var(--vs-surface)',
                    border: `1px solid ${
                      citationVerifyResult.overallStatus ===
                      'citation_live_linked'
                        ? 'var(--vs-pass-border)'
                        : citationVerifyResult.overallStatus ===
                            'bot_blocked_or_unreachable'
                          ? 'var(--vs-crit-border)'
                          : 'var(--vs-border-strong)'
                    }`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '6px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <StatusBadge
                        tone={
                          citationVerifyResult.overallStatus ===
                          'citation_live_linked'
                            ? 'pass'
                            : citationVerifyResult.overallStatus ===
                                'bot_blocked_or_unreachable'
                              ? 'critical'
                              : 'warn'
                        }
                      >
                        {citationVerifyResult.overallStatus ===
                        'citation_live_linked'
                          ? 'LINKED CITATION LIVE'
                          : citationVerifyResult.overallStatus ===
                              'mention_live_unlinked'
                            ? 'UNLINKED MENTION LIVE'
                            : citationVerifyResult.overallStatus ===
                                'bot_blocked_or_unreachable'
                              ? 'BOT BLOCKED / UNREACHABLE'
                              : 'NOT MENTIONED YET'}
                      </StatusBadge>
                      <StatusBadge>
                        {citationVerifyResult.sourceCategoryLabel}
                      </StatusBadge>
                      {citationVerifyResult.linkRelType === 'dofollow' ? (
                        <StatusBadge tone="pass">DOFOLLOW LINK</StatusBadge>
                      ) : citationVerifyResult.linkRelType ===
                        'nofollow_or_ugc' ? (
                        <StatusBadge tone="neutral">
                          UGC / NOFOLLOW LINK
                        </StatusBadge>
                      ) : citationVerifyResult.linkRelType ===
                        'unlinked_text_only' ? (
                        <StatusBadge tone="warn">TEXT DOMAIN ONLY</StatusBadge>
                      ) : null}
                      <span
                        className="vs-mono"
                        style={{
                          fontSize: '11px',
                          color: 'var(--vs-ink-secondary)',
                        }}
                      >
                        GPTBot: {citationVerifyResult.gptBotStatus ?? 'ERR'} ·
                        PerplexityBot:{' '}
                        {citationVerifyResult.perplexityBotStatus ?? 'ERR'}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'inline-flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                      }}
                    >
                      {citationVerifyResult.noteContent ? (
                        <button
                          type="button"
                          onClick={() => void handleCopyCitationVerifyNote()}
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        >
                          {copiedCitationVerifyNote
                            ? '✓ Note Copied'
                            : citationVerifyResult.overallStatus ===
                                'mention_live_unlinked'
                              ? 'Copy Link-Request Note'
                              : citationVerifyResult.overallStatus ===
                                  'not_mentioned_yet'
                                ? 'Copy Spec Inclusion Note'
                                : 'Copy Summary'}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setCitationVerifyResult(null)}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '4px 8px', fontSize: '11.5px' }}
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--vs-ink)',
                      marginBottom: citationVerifyResult.matchedSnippetExcerpt
                        ? '6px'
                        : 0,
                    }}
                  >
                    {citationVerifyResult.statusHeadline}
                  </div>

                  {citationVerifyResult.matchedSnippetExcerpt ? (
                    <div
                      style={{
                        padding: '7px 10px',
                        borderRadius: '5px',
                        background: 'var(--vs-surface-muted)',
                        border: '1px solid var(--vs-border)',
                        fontSize: '12px',
                        color: 'var(--vs-ink-secondary)',
                      }}
                    >
                      <strong>Matched page text:</strong>{' '}
                      &ldquo;{citationVerifyResult.matchedSnippetExcerpt}&rdquo;
                    </div>
                  ) : null}
                </div>
              ) : null}

              <table className="vs-table">
                <thead>
                  <tr>
                    <th>Source Domain &amp; Cited URL</th>
                    <th>Engines Citing</th>
                    <th>Rivals Fed</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCitationSources.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          padding: '16px',
                          fontSize: '13px',
                          color: 'var(--vs-ink-secondary)',
                        }}
                      >
                        No citation sources match this filter yet. Add a buyer
                        question below or switch back to{' '}
                        <strong>All Sources ({rankedCitationSources.length})</strong>.
                      </td>
                    </tr>
                  ) : null}
                  {filteredCitationSources.map((src) => {
                    const primaryUrl = src.urls[0] ?? `https://${src.sourceHost}`;
                    const isPitchSelected =
                      selectedCitationSourceHost === src.sourceHost;
                    return (
                      <tr key={src.sourceHost}>
                        <td>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <strong>{src.sourceHost}</strong>
                            <StatusBadge>{src.sourceCategoryLabel}</StatusBadge>
                            {src.urls.length > 1 ? (
                              <span
                                className="vs-mono"
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--vs-ink-muted)',
                                }}
                              >
                                (+{src.urls.length - 1} URL
                                {src.urls.length - 1 === 1 ? '' : 's'})
                              </span>
                            ) : null}
                          </div>
                          <div
                            className="vs-mono"
                            style={{
                              fontSize: '11.5px',
                              marginTop: '3px',
                              wordBreak: 'break-all',
                            }}
                          >
                            <a
                              href={primaryUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'var(--vs-ink-secondary)' }}
                            >
                              {primaryUrl}
                            </a>
                          </div>
                          <div
                            style={{
                              fontSize: '11.5px',
                              marginTop: '3px',
                              color: 'var(--vs-ink-muted)',
                            }}
                          >
                            {src.recommendedAction}
                          </div>
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              flexWrap: 'wrap',
                              gap: '4px',
                            }}
                          >
                            {src.enginesCiting.map((eng) => (
                              <StatusBadge key={eng}>
                                {eng.toUpperCase()}
                              </StatusBadge>
                            ))}
                          </div>
                        </td>
                        <td
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--vs-ink-secondary)',
                            maxWidth: '220px',
                          }}
                        >
                          {src.ownership === 'owned'
                            ? 'Direct brand asset'
                            : src.rivalsFed.length > 0
                              ? src.rivalsFed.join(' · ')
                              : 'Category peers'}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {src.ownership === 'citation_gap' ? (
                            <StatusBadge tone="critical">CITATION GAP</StatusBadge>
                          ) : src.ownership === 'co_cited' ? (
                            <StatusBadge tone="pass">BRAND CO-CITED</StatusBadge>
                          ) : (
                            <StatusBadge tone="pass">OWNED ASSET</StatusBadge>
                          )}
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyCitationSourceUrl(primaryUrl)
                              }
                              className="vs-btn vs-btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '11.5px' }}
                            >
                              {copiedCitationUrl === primaryUrl
                                ? '✓ Copied'
                                : 'Copy URL'}
                            </button>
                            {src.ownership !== 'owned' ? (
                              <>
                                <button
                                  type="button"
                                  disabled={verifyingCitationUrl !== null}
                                  onClick={() =>
                                    void handleVerifyOffSiteCitation(primaryUrl)
                                  }
                                  className="vs-btn vs-btn-secondary"
                                  style={{
                                    padding: '4px 8px',
                                    fontSize: '11.5px',
                                  }}
                                  title="Check whether this URL currently mentions or links to your brand and allows GPTBot/PerplexityBot"
                                >
                                  {verifyingCitationUrl === primaryUrl
                                    ? 'Checking...'
                                    : '✓ Check Live'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedCitationSourceHost((prev) =>
                                      prev === src.sourceHost
                                        ? null
                                        : src.sourceHost
                                    )
                                  }
                                  className="vs-btn vs-btn-secondary"
                                  style={{
                                    padding: '4px 9px',
                                    fontSize: '11.5px',
                                    borderColor: isPitchSelected
                                      ? 'var(--vs-ink)'
                                      : undefined,
                                  }}
                                >
                                  {isPitchSelected ? 'Selected' : 'Draft Pitch'}
                                </button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {activeOutreachTarget && targetedCitationOutreach ? (
              <div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '8px',
                  }}
                >
                  <span style={{ fontSize: '12.5px', fontWeight: 600 }}>
                    {activeOutreachTarget.sourceCategory === 'ugc_community'
                      ? 'Disclosed First-Party Community Reply — '
                      : activeOutreachTarget.sourceCategory ===
                          'review_directory'
                        ? 'Review Directory Profile & Customer Request Kit — '
                        : activeOutreachTarget.sourceCategory ===
                            'competitor_site'
                          ? 'Competitor Citation Counter-Playbook — '
                          : 'Targeted Editorial Inclusion Note — '}
                    <span className="vs-mono">
                      {activeOutreachTarget.sourceHost}
                    </span>
                  </span>
                  <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap' }}>
                    {activeOutreachTarget.sourceCategory ===
                    'competitor_site' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            void handleRunCompetitorXray(
                              activeOutreachTarget.sourceHost
                            )
                          }
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '3px 9px', fontSize: '11.5px' }}
                        >
                          X-Ray Competitor →
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCitationBlueprintType('vs_competitor');
                            setCustomCitationRival(
                              activeOutreachTarget.rivalsFed[0] ||
                                activeOutreachTarget.sourceHost
                            );
                            setExpandedCitationPageStudio(true);
                            setActiveTab('tab2_fixes');
                          }}
                          className="vs-btn"
                          style={{ padding: '3px 9px', fontSize: '11.5px' }}
                        >
                          Build Counter-Page in Step 02 →
                        </button>
                      </>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setSelectedCitationSourceHost(null)}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '3px 9px', fontSize: '11.5px' }}
                    >
                      Close Draft
                    </button>
                  </div>
                </div>
                <CodeArtifactCard
                  title={
                    activeOutreachTarget.sourceCategory === 'ugc_community'
                      ? `Disclosed Founder Thread Reply (${activeOutreachTarget.sourceHost})`
                      : activeOutreachTarget.sourceCategory ===
                          'review_directory'
                        ? `Directory Sync & Customer Review Kit (${activeOutreachTarget.sourceHost})`
                        : activeOutreachTarget.sourceCategory ===
                            'competitor_site'
                          ? `Competitor Displacement Plan (${activeOutreachTarget.sourceHost})`
                          : `Editorial Spec Update (${activeOutreachTarget.sourceHost})`
                  }
                  plainSummary={
                    isGuided
                      ? activeOutreachTarget.sourceCategory === 'ugc_community'
                        ? 'Transparent first-party founder reply sharing verified /agents.md facts in this buyer thread.'
                        : activeOutreachTarget.sourceCategory ===
                            'review_directory'
                          ? 'Sync your directory listing with /agents.md and invite candid, non-incentivized customer reviews.'
                          : activeOutreachTarget.sourceCategory ===
                              'competitor_site'
                            ? 'Publish a structured comparison route in Step 02 to win queries currently citing this rival.'
                            : 'Short, polite 4-sentence note sharing your verified /agents.md fact sheet with the article author.'
                      : undefined
                  }
                  fileHint={`Cited URL: ${activeOutreachTarget.urls[0] ?? activeOutreachTarget.sourceHost}`}
                  code={targetedCitationOutreach.content}
                  qualityScore={targetedCitationOutreach.score}
                  qualityBreakdown={targetedCitationOutreach.breakdown}
                />
              </div>
            ) : null}

            {/* Module 3: Query Fanout Decompiler & Citation Gap Map */}
            <div className="vs-card vs-table-wrap">
              <div
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid var(--vs-border)',
                  background: 'var(--vs-surface-subtle)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <strong style={{ fontSize: '13.5px' }}>
                  {isGuided
                    ? 'Questions Buyers Ask AI & Auto-Suggested Prompts'
                    : 'Module 3 — Prompt Discovery, Funnel Intent & Query Fanout Decompiler'}
                </strong>
                <form
                  onSubmit={handleAddPrompt}
                  style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap' }}
                >
                  <input
                    type="text"
                    value={newPromptText}
                    onChange={(e) => setNewPromptText(e.target.value)}
                    placeholder="Add buyer question (e.g. best B2B software or storefront for...)"
                    className="vs-input"
                    style={{
                      width: '300px',
                      maxWidth: '100%',
                      padding: '6px 10px',
                      fontSize: '12px',
                      fontFamily: 'var(--vs-sans)',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={addingPrompt}
                    className="vs-btn vs-btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    {addingPrompt ? 'Scanning 3 Engines...' : '+ Track Prompt'}
                  </button>
                </form>
              </div>

              {suggestedBuyerPrompts.length > 0 ? (
                <div
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--vs-border)',
                    background: 'var(--vs-surface-warm)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginBottom: '8px',
                    }}
                  >
                    <span className="vs-eyebrow" style={{ color: 'var(--vs-ink)' }}>
                      AUTO-SUGGESTED BUYER PROMPTS (1-CLICK SCAN ACROSS 3 ENGINES)
                    </span>
                    <span style={{ fontSize: '11.5px', color: 'var(--vs-ink-muted)' }}>
                      Synthesized from your Brand Truth Sheet &amp; named category rivals
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(260px, 1fr))',
                      gap: '8px',
                    }}
                  >
                    {suggestedBuyerPrompts.slice(0, 4).map((sug) => {
                      const isScanningThis =
                        scanningSuggestedPrompt === sug.promptText;
                      return (
                        <div
                          key={sug.promptText}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '6px',
                            border: '1px solid var(--vs-border)',
                            background: 'var(--vs-surface)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '8px',
                          }}
                        >
                          <div>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                                flexWrap: 'wrap',
                                marginBottom: '5px',
                              }}
                            >
                              <StatusBadge
                                tone={sug.isBranded ? 'neutral' : 'pass'}
                              >
                                {sug.shortBadge}
                              </StatusBadge>
                              <StatusBadge>
                                {sug.isBranded ? 'BRANDED' : 'UNBRANDED'}
                              </StatusBadge>
                            </div>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: '12.5px',
                                marginBottom: '3px',
                              }}
                            >
                              &ldquo;{sug.promptText}&rdquo;
                            </div>
                            <div
                              style={{
                                fontSize: '11.5px',
                                color: 'var(--vs-ink-secondary)',
                              }}
                            >
                              {sug.rationale}
                            </div>
                          </div>
                          <div>
                            <button
                              type="button"
                              disabled={scanningSuggestedPrompt !== null}
                              onClick={() =>
                                void handleTrackSuggestedPrompt(
                                  sug.promptText,
                                  sug.intentCategory
                                )
                              }
                              className="vs-btn vs-btn-secondary"
                              style={{ padding: '5px 10px', fontSize: '11.5px' }}
                            >
                              {isScanningThis
                                ? 'Scanning 3 Engines...'
                                : '+ Track & Scan →'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <table className="vs-table">
                <thead>
                  <tr>
                    <th>{isGuided ? 'Question Buyers Ask' : 'Buyer Prompt & Funnel Stage'}</th>
                    <th>
                      {isGuided
                        ? 'What AI Searches Behind the Scenes'
                        : 'Observed Engine Fanout Sub-Queries'}
                    </th>
                    <th>
                      {isGuided
                        ? 'Websites Mentioning Competitors'
                        : 'Unblurred Competitor Citation Targets'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {domainPrompts.map((p) => {
                    const relatedSnaps = domainSnapshots.filter(
                      (s) => s.prompt_id === p.id
                    );
                    const citedUrls = Array.from(
                      new Set(relatedSnaps.flatMap((s) => s.cited_source_urls))
                    );
                    const intentMeta = getPromptIntentMeta(
                      p.intent_category,
                      p.prompt_text,
                      activeDomain.brand_name
                    );
                    return (
                      <tr key={p.id}>
                        <td>
                          <div style={{ fontWeight: 600, marginBottom: '5px' }}>
                            {p.prompt_text}
                          </div>
                          <div
                            style={{
                              display: 'inline-flex',
                              gap: '5px',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                            }}
                          >
                            <StatusBadge
                              tone={intentMeta.isBranded ? 'neutral' : 'pass'}
                            >
                              {intentMeta.shortBadge}
                            </StatusBadge>
                            <StatusBadge>
                              {intentMeta.isBranded ? 'BRANDED' : 'UNBRANDED'}
                            </StatusBadge>
                            <button
                              type="button"
                              disabled={
                                rescanningPromptId !== null ||
                                deletingPromptId !== null
                              }
                              onClick={() => void handleRescanPrompt(p.id)}
                              className="vs-btn vs-btn-secondary"
                              style={{ padding: '2px 7px', fontSize: '10.5px' }}
                              title="Re-scan this prompt across ChatGPT, Gemini & Perplexity"
                            >
                              {rescanningPromptId === p.id
                                ? 'Scanning...'
                                : '↻ Re-Scan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCitationBlueprintType('buyer_guide');
                                setCustomCitationPrompt(p.prompt_text);
                                setExpandedCitationPageStudio(true);
                                setActiveTab('tab2_fixes');
                              }}
                              className="vs-btn vs-btn-secondary"
                              style={{ padding: '2px 7px', fontSize: '10.5px' }}
                              title="Generate an Answer-First Buyer Guide page for this prompt in Step 02"
                            >
                              Draft Answer Page →
                            </button>
                            {!isProtectedDemoSeedDomain ||
                            domainPrompts.length > 1 ? (
                              <button
                                type="button"
                                disabled={
                                  deletingPromptId !== null ||
                                  rescanningPromptId !== null
                                }
                                onClick={() =>
                                  void handleDeletePrompt(p.id, p.prompt_text)
                                }
                                className="vs-btn vs-btn-secondary"
                                style={{
                                  padding: '2px 7px',
                                  fontSize: '10.5px',
                                  color: 'var(--vs-crit-fg)',
                                }}
                                title="Remove prompt to free up plan quota"
                              >
                                {deletingPromptId === p.id
                                  ? 'Removing...'
                                  : 'Remove'}
                              </button>
                            ) : null}
                          </div>
                        </td>
                        <td>
                          {p.decompiled_fanout_queries.map((q) => (
                            <div
                              key={q}
                              className="vs-mono"
                              style={{
                                fontSize: '12px',
                                marginBottom: '4px',
                                color: 'var(--vs-ink-secondary)',
                              }}
                            >
                              → {q}
                            </div>
                          ))}
                        </td>
                        <td className="vs-mono" style={{ fontSize: '12px' }}>
                          {citedUrls.map((u) => (
                            <div key={u} style={{ marginBottom: '4px' }}>
                              <a
                                href={u}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: 'var(--vs-ink)' }}
                              >
                                {u}
                              </a>
                            </div>
                          ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
              </div>
            ) : null}

            {/* Zone 02: Agency 60-Second White-Label Pitch Mode */}
            <div id="vs-step3-whitelabel" className="vs-console-zone">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 2 OF 4 · CLIENT & AGENCY LINKS' : 'ZONE 02 · WHITE-LABEL PROSPECTING & DEAL ALERTS'}
                title={
                  isGuided
                    ? 'Create Branded Client Audit Links (For Agencies & Consultants)'
                    : '60-Second White-Label /audit/[slug] Pipeline, PDF Briefs & Open Telemetry'
                }
                howToUse={
                  isGuided
                    ? 'How to use: Enter 1–10 client domains with your logo and booking link to create clean shareable scorecards—we email you when a prospect opens it, saves the PDF, or clicks your CTA.'
                    : 'Mints isolated white-label /audit/[slug] scorecards (0 Verisource chrome), tracks bot-filtered OPENED, PDF SAVED, and CTA CLICKED signals, and generates 3-touch sequences.'
                }
                badgeText={`${data.pitchReports.length} ACTIVE LINK(S)`}
              />

            {/* Module 4: Agency 60-Second White-Label Pitch Mode (Single + Batch Prospecting) */}
            <div className="vs-grid-2">
              <form
                onSubmit={handleGeneratePitchLink}
                className="vs-card"
                style={{ padding: '18px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginBottom: '12px',
                  }}
                >
                  <div style={{ flex: '1 1 220px' }}>
                    <strong style={{ fontSize: '14px' }}>
                      {isGuided
                        ? 'Create Shareable Client Audit Pages (60 Seconds)'
                        : 'Module 4 — White-Label Prospect Pitch & Batch Pipeline'}
                    </strong>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--vs-ink-muted)',
                        marginTop: '2px',
                      }}
                    >
                      {isGuided
                        ? 'Scan one client site or paste a list to build branded report pages with ready-to-send intro emails.'
                        : 'Scans 1–10 prospect domains in parallel and mints agency-branded /audit/[slug] reports.'}
                    </div>
                  </div>

                  <div
                    role="group"
                    aria-label="Prospect input mode"
                    className="vs-pill-group"
                  >
                    <button
                      type="button"
                      className="vs-pill-btn vs-pill-btn-sm"
                      data-active={
                        pitchInputMode === 'single' ? 'true' : 'false'
                      }
                      onClick={() => setPitchInputMode('single')}
                    >
                      Single Site
                    </button>
                    <button
                      type="button"
                      className="vs-pill-btn vs-pill-btn-sm"
                      data-active={
                        pitchInputMode === 'batch' ? 'true' : 'false'
                      }
                      onClick={() => setPitchInputMode('batch')}
                    >
                      Batch List
                    </button>
                  </div>
                </div>

                {pitchInputMode === 'single' ? (
                  <>
                    <label style={{ fontSize: '12px', fontWeight: 600 }}>
                      {isGuided ? 'Client Website' : 'Prospect Domain'}
                    </label>
                    <input
                      type="text"
                      required
                      value={pitchDomain}
                      onChange={(e) => setPitchDomain(e.target.value)}
                      className="vs-input"
                      style={{ marginBottom: '10px' }}
                    />
                  </>
                ) : (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        marginBottom: '6px',
                      }}
                    >
                      <label style={{ fontSize: '12px', fontWeight: 600 }}>
                        {isGuided
                          ? 'Client Websites (1 per line — up to 10)'
                          : 'Prospect Domains Batch (1 per line or CSV, max 10)'}
                      </label>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <StatusBadge
                          tone={
                            batchQueuedDomainPreview.error
                              ? 'critical'
                              : batchQueuedDomainPreview.count > 0
                                ? 'pass'
                                : 'neutral'
                          }
                        >
                          {`${batchQueuedDomainPreview.count}/10 QUEUED`}
                        </StatusBadge>
                        <label
                          className="vs-btn vs-btn-secondary"
                          style={{
                            padding: '3px 9px',
                            fontSize: '11px',
                            cursor: 'pointer',
                          }}
                          title="Import .csv, .tsv, or .txt prospect list (Apollo, Clay, StoreLeads, HubSpot)"
                        >
                          ↑ Upload CSV
                          <input
                            type="file"
                            accept=".csv,.tsv,.txt,text/csv,text/plain"
                            onChange={handleImportProspectCsvFile}
                            style={{ display: 'none' }}
                          />
                        </label>
                      </div>
                    </div>
                    <textarea
                      required
                      rows={4}
                      placeholder={'vanguardfreight.io\nlinear.app\nstripe.com'}
                      value={batchPitchDomains}
                      onChange={(e) => setBatchPitchDomains(e.target.value)}
                      className="vs-input vs-mono"
                      style={{
                        marginBottom: '10px',
                        fontSize: '12.5px',
                        lineHeight: 1.5,
                        resize: 'vertical',
                      }}
                    />
                  </>
                )}

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 110px',
                    gap: '10px',
                    marginBottom: '10px',
                  }}
                >
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600 }}>
                      Your Agency Brand Name
                    </label>
                    <input
                      type="text"
                      value={agencyName}
                      onChange={(e) => setAgencyName(e.target.value)}
                      className="vs-input"
                      style={{ fontFamily: 'var(--vs-sans)' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600 }}>
                      Brand Hex
                    </label>
                    <input
                      type="text"
                      value={agencyColor}
                      onChange={(e) => setAgencyColor(e.target.value)}
                      className="vs-input"
                    />
                  </div>
                </div>

                <label style={{ fontSize: '12px', fontWeight: 600 }}>
                  Agency Logo URL (Optional — https:// PNG or SVG)
                </label>
                <input
                  type="url"
                  placeholder="https://youragency.com/logo.svg"
                  value={agencyLogoUrl}
                  onChange={(e) => setAgencyLogoUrl(e.target.value)}
                  className="vs-input"
                  style={{ marginBottom: '10px' }}
                />

                <label style={{ fontSize: '12px', fontWeight: 600 }}>
                  Booking / Calendar CTA Link
                </label>
                <input
                  type="url"
                  value={agencyCtaUrl}
                  onChange={(e) => setAgencyCtaUrl(e.target.value)}
                  className="vs-input"
                  style={{ marginBottom: '14px' }}
                />

                <button
                  type="submit"
                  disabled={generatingPitch}
                  className="vs-btn"
                  style={{ width: '100%' }}
                >
                  {generatingPitch
                    ? pitchInputMode === 'batch'
                      ? 'Scanning Batch & Minting Slugs...'
                      : 'Scanning Prospect & Minting Slug...'
                    : pitchInputMode === 'batch'
                      ? isGuided
                        ? 'Build All Client Audit Pages'
                        : 'Run Batch Audit & Mint Pitch Slugs'
                      : 'Generate White-Label Pitch URL'}
                </button>
              </form>

              <div className="vs-card vs-table-wrap">
                <div
                  style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--vs-border)',
                    background: 'var(--vs-surface-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '13.5px' }}>
                      {isGuided
                        ? 'Your Shareable Client Links'
                        : 'Active Prospect Pitch Links'}
                    </strong>
                    <span
                      className="vs-mono"
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--vs-ink-muted)',
                        marginLeft: '8px',
                      }}
                    >
                      ({data.pitchReports.length})
                    </span>
                  </div>

                  {data.pitchReports.length > 0 ? (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={syncingPitchOpens}
                        onClick={() => void handleSyncPitchEngagement()}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        title="Pull live prospect opens, PDF saves, and booking CTA clicks without re-running LLM scans"
                      >
                        {syncingPitchOpens ? 'Syncing...' : '↻ Sync Opens'}
                      </button>
                      <button
                        type="button"
                        onClick={handleExportOutreachCsv}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        title="Download 18-column Engagement & Outreach CSV (opens, PDF saves, CTA clicks, LinkedIn <=195c, Warm Reply & 3-touch sequence)"
                      >
                        ↓ Export CSV (18 Cols)
                      </button>
                      <button
                        type="button"
                        onClick={handleExportOutreachPlaybook}
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        title="Download Fact-Verified Markdown Cold-Outreach Playbook"
                      >
                        ↓ Playbook (.md)
                      </button>
                    </div>
                  ) : null}
                </div>

                {data.pitchReports.length > 0 ? (
                  <div
                    style={{
                      padding: '8px 16px',
                      borderBottom: '1px solid var(--vs-border)',
                      background: 'var(--vs-surface-warm)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <span
                      className="vs-eyebrow"
                      style={{ color: 'var(--vs-ink-secondary)' }}
                    >
                      FILTER BY PROSPECT OPENS:
                    </span>
                    <div
                      role="group"
                      aria-label="Filter pitch reports by prospect engagement"
                      className="vs-pill-group"
                    >
                      {(
                        [
                          {
                            id: 'all',
                            label: `All (${pitchEngagementCounts.allCount})`,
                          },
                          {
                            id: 'cta_clicked',
                            label: `CTA Clicked (${pitchEngagementCounts.ctaClickedCount})`,
                          },
                          {
                            id: 'opened_hot',
                            label:
                              pitchEngagementCounts.hotCount > 0
                                ? `Opened by Prospect (${pitchEngagementCounts.openedCount} · ${pitchEngagementCounts.hotCount} Hot)`
                                : `Opened by Prospect (${pitchEngagementCounts.openedCount})`,
                          },
                          {
                            id: 'awaiting_open',
                            label: `Awaiting Open (${pitchEngagementCounts.awaitingOpenCount})`,
                          },
                        ] as const
                      ).map((pill) => {
                        const active = pitchEngagementFilter === pill.id;
                        return (
                          <button
                            key={pill.id}
                            type="button"
                            className="vs-pill-btn vs-pill-btn-sm"
                            data-active={active ? 'true' : 'false'}
                            onClick={() => setPitchEngagementFilter(pill.id)}
                          >
                            {pill.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <table className="vs-table">
                  <thead>
                    <tr>
                      <th>Prospect</th>
                      <th>Score</th>
                      <th>Views</th>
                      <th>Share Link</th>
                      <th style={{ textAlign: 'right' }}>Outreach</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPitchReports.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          style={{
                            padding: '16px',
                            fontSize: '12.5px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          {pitchEngagementFilter === 'cta_clicked'
                            ? 'No booking CTA clicks recorded yet. When a prospect clicks your calendar link on /audit/[slug], it logs here and triggers an email alert.'
                            : pitchEngagementFilter === 'opened_hot'
                              ? 'No prospect opens recorded yet. Send Touch 1 (Day 0) below — human opens on /audit/[slug] appear here automatically.'
                              : pitchEngagementFilter === 'awaiting_open'
                                ? 'Every minted prospect link has already been opened at least once.'
                                : 'Mint your first white-label /audit/[slug] link on the left.'}
                        </td>
                      </tr>
                    ) : null}
                    {filteredPitchReports.map((r) => {
                      const isSelected =
                        selectedPitchReport?.share_slug === r.share_slug;
                      return (
                        <tr key={r.id}>
                          <td>
                            <strong>{r.prospect_brand_name}</strong>
                            <div
                              className="vs-mono"
                              style={{
                                fontSize: '11.5px',
                                color: 'var(--vs-ink-muted)',
                              }}
                            >
                              {r.prospect_domain}
                            </div>
                          </td>
                          <td className="vs-mono">{r.visibility_score}/100</td>
                          <td>
                            <div
                              style={{
                                display: 'inline-flex',
                                flexDirection: 'column',
                                alignItems: 'flex-start',
                                gap: '4px',
                              }}
                            >
                              {(r.summary_payload?.cta_clicks_count ?? 0) >= 1 ? (
                                <StatusBadge tone="pass">
                                  {`CTA CLICKED · ${r.summary_payload.cta_clicks_count}x`}
                                </StatusBadge>
                              ) : null}
                              {(r.summary_payload?.pdf_exports_count ?? 0) >= 1 ? (
                                <StatusBadge tone="pass">
                                  {`PDF SAVED · ${r.summary_payload.pdf_exports_count}x`}
                                </StatusBadge>
                              ) : null}
                              {r.views_count >= 3 ? (
                                <StatusBadge tone="pass">
                                  HOT · {r.views_count} VIEWS
                                </StatusBadge>
                              ) : r.views_count >= 1 ? (
                                <StatusBadge tone="pass">
                                  OPENED · {r.views_count}x
                                </StatusBadge>
                              ) : (r.summary_payload?.cta_clicks_count ?? 0) ===
                                  0 &&
                                (r.summary_payload?.pdf_exports_count ?? 0) ===
                                  0 ? (
                                <StatusBadge>
                                  {isGuided ? 'UNOPENED' : 'SENT · 0'}
                                </StatusBadge>
                              ) : null}
                            </div>
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                              }}
                            >
                              <Link
                                href={`/audit/${r.share_slug}`}
                                className="vs-mono"
                                style={{ fontSize: '12px', color: 'var(--vs-ink)' }}
                              >
                                /audit/{r.share_slug} →
                              </Link>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyPitchShareUrl(r.share_slug)
                                }
                                className="vs-btn vs-btn-secondary"
                                style={{
                                  padding: '3px 8px',
                                  fontSize: '11px',
                                }}
                                title="Copy shareable /audit/[slug] link to clipboard"
                              >
                                {copiedPitchSlug === r.share_slug
                                  ? '✓ Copied'
                                  : 'Copy URL'}
                              </button>
                            </div>
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              {accessToken ||
                              data.mode === 'mock' ||
                              r.expires_at !== null ? (
                                <button
                                  type="button"
                                  disabled={refreshingPitchSlug !== null}
                                  onClick={() =>
                                    void handleRefreshPitchReport(r.share_slug)
                                  }
                                  className="vs-btn vs-btn-secondary"
                                  style={{
                                    padding: '4px 8px',
                                    fontSize: '11.5px',
                                  }}
                                  title="Re-scan client domain across ChatGPT, Gemini & Perplexity and update this /audit/[slug] link in-place"
                                >
                                  {refreshingPitchSlug === r.share_slug
                                    ? 'Refreshing...'
                                    : '↻'}
                                </button>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => setSelectedPitchSlug(r.share_slug)}
                                className="vs-btn vs-btn-secondary"
                                style={{
                                  padding: '4px 9px',
                                  fontSize: '11.5px',
                                  borderColor: isSelected
                                    ? 'var(--vs-ink)'
                                    : undefined,
                                }}
                              >
                                {isSelected ? 'Selected' : 'Cold Note'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedPitchReport && pitchOutreachArtifact ? (
              <div style={{ marginBottom: '22px' }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginBottom: '8px',
                  }}
                >
                  <span
                    className="vs-eyebrow"
                    style={{ color: 'var(--vs-ink-secondary)' }}
                  >
                    {isGuided
                      ? '3-STEP EMAIL FOLLOW-UP SEQUENCE'
                      : 'FACT-VERIFIED 3-TOUCH SEQUENCE (INSTANTLY / SMARTLEAD / GMAIL)'}
                  </span>
                  <div
                    style={{
                      display: 'inline-flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadPitchClientBrief(selectedPitchReport)
                      }
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                      title="Download white-label Executive Brief (.md) to attach in Slack, Notion, or email"
                    >
                      ↓ Client Brief (.md)
                    </button>
                    {accessToken ||
                    data.mode === 'mock' ||
                    selectedPitchReport.expires_at !== null ? (
                      <button
                        type="button"
                        disabled={refreshingPitchSlug !== null}
                        onClick={() =>
                          void handleRefreshPitchReport(
                            selectedPitchReport.share_slug
                          )
                        }
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        title="Re-run 3-engine audit and update this /audit/[slug] link in-place"
                      >
                        {refreshingPitchSlug === selectedPitchReport.share_slug
                          ? 'Refreshing Brief...'
                          : '↻ Refresh Live Brief'}
                      </button>
                    ) : null}
                    <div
                      role="group"
                      aria-label="Cold outreach sequence touch"
                      className="vs-pill-group"
                    >
                      {(
                        [
                          { id: 'day0', label: 'Touch 1 · Day 0' },
                          { id: 'day3', label: 'Touch 2 · Day 3' },
                          { id: 'day7', label: 'Touch 3 · Day 7' },
                          { id: 'warm_reply', label: 'Warm Reply' },
                          { id: 'linkedin_195', label: 'LinkedIn <=195c' },
                        ] as const
                      ).map((step) => {
                        const active = selectedOutreachTouch === step.id;
                        return (
                          <button
                            key={step.id}
                            type="button"
                            className="vs-pill-btn vs-pill-btn-sm"
                            data-active={active ? 'true' : 'false'}
                            onClick={() => setSelectedOutreachTouch(step.id)}
                          >
                            {step.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <CodeArtifactCard
                  title={
                    selectedOutreachTouch === 'day0'
                      ? `Touch 1 (Day 0) — Diagnostic Scorecard (${selectedPitchReport.prospect_brand_name})`
                      : selectedOutreachTouch === 'day3'
                        ? `Touch 2 (Day 3) — Technical Gap Reply (${selectedPitchReport.prospect_brand_name})`
                        : selectedOutreachTouch === 'day7'
                          ? `Touch 3 (Day 7) — Direct Fix Handoff (${selectedPitchReport.prospect_brand_name})`
                          : selectedOutreachTouch === 'warm_reply'
                            ? `Warm Engagement Reply — Opened / PDF Saved (${selectedPitchReport.prospect_brand_name})`
                            : `LinkedIn Connection Note <= 195 Chars (${selectedPitchReport.prospect_brand_name})`
                  }
                  plainSummary={
                    isGuided
                      ? selectedOutreachTouch === 'day0'
                        ? 'First message introducing the client audit link.'
                        : selectedOutreachTouch === 'day3'
                          ? 'Polite Day 3 thread reply highlighting why competitors rank higher in AI.'
                          : selectedOutreachTouch === 'day7'
                            ? 'Calm Day 7 final follow-up offering the finished website fixes.'
                            : selectedOutreachTouch === 'warm_reply'
                              ? 'Zero-creepiness warm follow-up after a prospect opens the brief or saves the PDF.'
                              : 'Compact <= 195-character note that fits free-tier LinkedIn connection requests.'
                      : undefined
                  }
                  fileHint={`Target: https://verisource.dev/audit/${selectedPitchReport.share_slug} · Export Engagement CSV above for all 18 columns`}
                  code={pitchOutreachArtifact.content}
                  qualityScore={pitchOutreachArtifact.score}
                  qualityBreakdown={pitchOutreachArtifact.breakdown}
                />
              </div>
            ) : null}
            </div>

            {/* Zone 03: Paid MCP Server Connection Hub & Subscriber 25% Partner Hub */}
            <div className="vs-console-zone">
              <ConsoleZoneHeader
                zoneTag={isGuided ? 'SECTION 3 & 4 · AI AGENT SYNC & 25% PARTNER CREDIT' : 'ZONE 03 & 04 · STREAMABLE HTTP /MCP & PARTNER ENGINE'}
                title={
                  isGuided
                    ? 'Optional: Connect Desktop AI Agents (/mcp) or Earn 25% Referral Credit'
                    : 'Stateless Streamable HTTP /mcp Keys & 25% Recurring Partner Link'
                }
                howToUse={
                  isGuided
                    ? 'How to use: Open the first drawer to connect Claude Desktop, Cursor, or Antigravity directly to your workspace, or open the second drawer to share Verisource and cover your monthly plan.'
                    : 'Mint SHA-256 Bearer tokens for https://mcp.verisource.dev/mcp, run live endpoint diagnostics, or activate your 90-day Stripe-synced 25% recurring referral link.'
                }
                badgeText="INTEGRATIONS & REWARDS"
              />

            {/* Paid MCP Server Connection Hub: Plan-aware + Guided/Pro progressive disclosure */}
            <div id="vs-mcp-connection-hub">
              {!hasPaidMcpEntitlement ? (
                <div
                  className="vs-card"
                  style={{
                    padding: '18px 20px',
                    background: 'var(--vs-surface-warm)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                  }}
                >
                  <div style={{ maxWidth: '640px' }}>
                    <div className="vs-eyebrow" style={{ marginBottom: '4px' }}>
                      PAID /MCP ENGINE · PRO &amp; AGENCY TIERS
                    </div>
                    <strong style={{ fontSize: '14px' }}>
                      Connect Claude Desktop, Cursor, Windsurf, or Antigravity Directly to Your Workspace
                    </strong>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--vs-ink-secondary)',
                        marginTop: '4px',
                        lineHeight: 1.55,
                      }}
                    >
                      Your current plan includes Console Step 01–03 audits, 1-click AI fix prompts, and the free{' '}
                      <code className="vs-mono">scan_domain_ai_readiness</code> /mcp preview tool. Upgrade to{' '}
                      <strong>Pro + MCP Engine ($99/mo · 1,000 monthly credits)</strong> so your local AI agents can query citation gaps, check pricing accuracy, and pull validated{' '}
                      <code className="vs-mono">JSON-LD</code> and{' '}
                      <code className="vs-mono">/agents.md</code> fixes directly.
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    <Link href="/pricing?plan=pro_99" className="vs-btn">
                      Upgrade to Pro + MCP Engine →
                    </Link>
                    <Link href="/mcp-guide" className="vs-btn vs-btn-secondary">
                      View /mcp Guide
                    </Link>
                  </div>
                </div>
              ) : (
                (() => {
                  const mcpHubInner = (
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          marginBottom: '14px',
                        }}
                      >
                        <div>
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <strong style={{ fontSize: '14px' }}>
                              Paid Streamable HTTP /mcp Connection Hub
                            </strong>
                            <StatusBadge
                              tone={mcpCreditsRemaining > 0 ? 'pass' : 'warn'}
                            >
                              {mcpCreditsRemaining.toLocaleString()} /{' '}
                              {mcpCreditsLimit.toLocaleString()} CREDITS LEFT
                            </StatusBadge>
                          </div>
                          <div
                            style={{
                              fontSize: '12.5px',
                              color: 'var(--vs-ink-muted)',
                              marginTop: '3px',
                            }}
                          >
                            Connect Claude Desktop, Cursor IDE, Antigravity, Windsurf, or HTTP scripts via SHA-256 Bearer key (1 credit cached read / 10 credits live scan · 0 credits to test connection).
                          </div>
                        </div>

                        <form
                          onSubmit={handleMintMcpKey}
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <input
                            type="text"
                            value={keyLabel}
                            onChange={(e) => setKeyLabel(e.target.value)}
                            placeholder="Agent Key Label"
                            className="vs-input"
                            style={{
                              width: '220px',
                              fontFamily: 'var(--vs-sans)',
                              padding: '8px 10px',
                            }}
                          />
                          <button
                            type="submit"
                            disabled={mintingKey}
                            className="vs-btn"
                          >
                            {mintingKey ? 'Minting...' : '+ Mint vs_live_ Key'}
                          </button>
                        </form>
                      </div>

                      {newlyMintedRawKey ? (
                        <div
                          style={{
                            padding: '10px 14px',
                            marginBottom: '14px',
                            background: 'var(--vs-warn-bg)',
                            border: '1px solid var(--vs-warn-border)',
                            color: 'var(--vs-warn-fg)',
                            borderRadius: '6px',
                            fontSize: '12.5px',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                          }}
                        >
                          <div>
                            <strong>Copy your secret key now (shown once):</strong>{' '}
                            <code
                              className="vs-mono"
                              style={{ wordBreak: 'break-all' }}
                            >
                              {newlyMintedRawKey}
                            </code>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleCopyRawMcpKey()}
                            className="vs-btn vs-btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '11.5px' }}
                          >
                            {copiedMcpRawKey ? '✓ Key Copied' : 'Copy Secret Key'}
                          </button>
                        </div>
                      ) : null}

                      {/* 1-Click Live /mcp Connection Verifier */}
                      <div
                        style={{
                          padding: '12px 14px',
                          marginBottom: '14px',
                          background: 'var(--vs-surface-muted)',
                          border: '1px solid var(--vs-border)',
                          borderRadius: '6px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                          }}
                        >
                          <div>
                            <div
                              className="vs-eyebrow"
                              style={{
                                marginBottom: '2px',
                                color: 'var(--vs-ink-secondary)',
                              }}
                            >
                              LIVE EDGE HANDSHAKE VERIFIER · 0 CREDITS CHARGED
                            </div>
                            <div
                              style={{
                                fontSize: '12.5px',
                                color: 'var(--vs-ink-secondary)',
                              }}
                            >
                              Verify <code className="vs-mono">https://mcp.verisource.dev/mcp</code> tool discovery, active SHA-256 key status, and remaining monthly credits.
                            </div>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <input
                              type="password"
                              value={mcpTestKeyInput}
                              onChange={(e) =>
                                setMcpTestKeyInput(e.target.value)
                              }
                              placeholder="Optional: paste vs_live_ key to verify"
                              className="vs-input vs-mono"
                              style={{
                                width: '240px',
                                fontSize: '11.5px',
                                padding: '7px 10px',
                              }}
                            />
                            <button
                              type="button"
                              disabled={verifyingMcpConnection}
                              onClick={() => void handleVerifyMcpConnection()}
                              className="vs-btn vs-btn-secondary"
                              style={{ padding: '7px 12px', fontSize: '12px' }}
                            >
                              {verifyingMcpConnection
                                ? 'Testing /mcp...'
                                : '⚡ Test Live /mcp Connection'}
                            </button>
                          </div>
                        </div>

                        {mcpVerifyResult ? (
                          <div
                            id="vs-mcp-verify-result"
                            style={{
                              marginTop: '12px',
                              padding: '12px 14px',
                              borderRadius: '6px',
                              background: mcpVerifyResult.readyForPaidTools
                                ? 'var(--vs-pass-bg)'
                                : 'var(--vs-surface)',
                              border: `1px solid ${
                                mcpVerifyResult.readyForPaidTools
                                  ? 'var(--vs-pass-border)'
                                  : 'var(--vs-border-strong)'
                              }`,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '8px',
                                marginBottom: '6px',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  alignItems: 'center',
                                  gap: '8px',
                                }}
                              >
                                <StatusBadge
                                  tone={
                                    mcpVerifyResult.readyForPaidTools
                                      ? 'pass'
                                      : mcpVerifyResult.endpointReachable
                                        ? 'warn'
                                        : 'critical'
                                  }
                                >
                                  {mcpVerifyResult.readyForPaidTools
                                    ? 'PAID /MCP READY'
                                    : mcpVerifyResult.keyStatus ===
                                        'no_active_key'
                                      ? 'MINT KEY ABOVE'
                                      : 'CHECK KEY STATUS'}
                                </StatusBadge>
                                <span
                                  className="vs-mono"
                                  style={{
                                    fontSize: '11.5px',
                                    color: 'var(--vs-ink-secondary)',
                                  }}
                                >
                                  HTTP {mcpVerifyResult.httpStatus} ·{' '}
                                  {mcpVerifyResult.latencyMs}ms ·{' '}
                                  {mcpVerifyResult.creditsRemaining.toLocaleString()}{' '}
                                  / {mcpVerifyResult.creditsLimit.toLocaleString()}{' '}
                                  credits left
                                </span>
                              </div>
                              <span
                                className="vs-mono"
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--vs-ink-muted)',
                                }}
                              >
                                0 credits charged
                              </span>
                            </div>

                            <div
                              style={{
                                fontSize: '12.5px',
                                color: 'var(--vs-ink)',
                                lineHeight: 1.5,
                              }}
                            >
                              {mcpVerifyResult.summaryMessage}
                            </div>

                            {mcpVerifyResult.exposedTools.length > 0 ? (
                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '6px',
                                  marginTop: '8px',
                                }}
                              >
                                {mcpVerifyResult.exposedTools.map((toolName) => (
                                  <span
                                    key={toolName}
                                    className="vs-mono"
                                    style={{
                                      fontSize: '11px',
                                      padding: '2px 8px',
                                      borderRadius: '999px',
                                      background: 'var(--vs-surface)',
                                      border: '1px solid var(--vs-border)',
                                      color: 'var(--vs-ink-secondary)',
                                    }}
                                  >
                                    ✓ {toolName}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      {/* 5-Client Tactile Pill Selector */}
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          marginBottom: '10px',
                        }}
                      >
                        <span
                          className="vs-eyebrow"
                          style={{ color: 'var(--vs-ink-secondary)' }}
                        >
                          SELECT YOUR AI CLIENT / IDE:
                        </span>
                        <div
                          role="group"
                          aria-label="MCP client configuration target"
                          className="vs-pill-group"
                        >
                          {MCP_CLIENT_APP_OPTIONS.map((opt) => {
                            const active = selectedMcpClient === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                className="vs-pill-btn vs-pill-btn-sm"
                                data-active={active ? 'true' : 'false'}
                                onClick={() => {
                                  setSelectedMcpClient(opt.id);
                                  setCopiedMcpStarterPrompt(false);
                                }}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div
                        style={{
                          padding: '9px 12px',
                          marginBottom: '10px',
                          background: 'var(--vs-surface-warm)',
                          border: '1px solid var(--vs-border)',
                          borderRadius: '6px',
                          fontSize: '12.5px',
                          color: 'var(--vs-ink-secondary)',
                          lineHeight: 1.5,
                        }}
                      >
                        <strong style={{ color: 'var(--vs-ink)' }}>
                          Setup ({activeMcpSetup.configFilePath}):
                        </strong>{' '}
                        {activeMcpSetup.setupStepsText}
                        {activeMcpSetup.keyState ===
                        'active_prefix_placeholder' ? (
                          <span>
                            {' '}
                            Replace{' '}
                            <code className="vs-mono">
                              {activeMcpKeyRow?.key_prefix}...PASTE_YOUR_SECRET_KEY
                            </code>{' '}
                            with your saved secret token, or click{' '}
                            <strong>+ Mint vs_live_ Key</strong> above to generate a fresh pre-filled key.
                          </span>
                        ) : activeMcpSetup.keyState ===
                          'unminted_placeholder' ? (
                          <span>
                            {' '}
                            Click <strong>+ Mint vs_live_ Key</strong> above first to auto-fill your live{' '}
                            <code className="vs-mono">vs_live_</code> Bearer key into this snippet.
                          </span>
                        ) : null}
                      </div>

                      <CodeArtifactCard
                        title={`${activeMcpSetup.label} — ${activeMcpSetup.configFilePath} (Streamable HTTP — No Deprecated /sse)`}
                        fileHint="Endpoint: https://mcp.verisource.dev/mcp"
                        code={activeMcpSetup.configSnippet}
                      />

                      {/* Domain-Tailored Starter Agent Prompt */}
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '11px 14px',
                          background: 'var(--vs-surface-muted)',
                          border: '1px solid var(--vs-border)',
                          borderRadius: '6px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                        }}
                      >
                        <div style={{ flex: '1 1 420px' }}>
                          <div
                            className="vs-eyebrow"
                            style={{
                              marginBottom: '3px',
                              color: 'var(--vs-ink-secondary)',
                            }}
                          >
                            FIRST AGENT PROMPT FOR {activeMcpSetup.label.toUpperCase()}
                          </div>
                          <div
                            className="vs-mono"
                            style={{
                              fontSize: '12px',
                              color: 'var(--vs-ink)',
                              lineHeight: 1.5,
                              wordBreak: 'break-word',
                            }}
                          >
                            {activeMcpSetup.starterAgentPrompt}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyMcpStarterPrompt(
                              activeMcpSetup.starterAgentPrompt
                            )
                          }
                          className="vs-btn vs-btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          {copiedMcpStarterPrompt
                            ? '✓ Starter Prompt Copied'
                            : 'Copy Starter Agent Prompt'}
                        </button>
                      </div>

                      {data.mcpApiKeys.length > 0 ? (
                        <div
                          className="vs-table-wrap"
                          style={{
                            marginTop: '16px',
                            border: '1px solid var(--vs-border)',
                            borderRadius: '6px',
                          }}
                        >
                          <table className="vs-table">
                            <thead>
                              <tr>
                                <th>Key Prefix (SHA-256)</th>
                                <th>Agent Label</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'right' }}>
                                  Access Control
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {data.mcpApiKeys.map((k) => (
                                <tr key={k.id}>
                                  <td
                                    className="vs-mono"
                                    style={{ fontSize: '12px' }}
                                  >
                                    {k.key_prefix}••••••••
                                  </td>
                                  <td style={{ fontSize: '13px' }}>{k.label}</td>
                                  <td>
                                    <StatusBadge
                                      tone={k.is_active ? 'pass' : 'critical'}
                                    >
                                      {k.is_active ? 'ACTIVE' : 'REVOKED'}
                                    </StatusBadge>
                                  </td>
                                  <td style={{ textAlign: 'right' }}>
                                    {k.is_active ? (
                                      <button
                                        type="button"
                                        disabled={revokingKeyId === k.id}
                                        onClick={() =>
                                          void handleRevokeMcpKey(k.id)
                                        }
                                        className="vs-btn vs-btn-secondary"
                                        style={{
                                          padding: '4px 10px',
                                          fontSize: '11.5px',
                                          color: 'var(--vs-crit-fg)',
                                        }}
                                      >
                                        {revokingKeyId === k.id
                                          ? 'Revoking...'
                                          : 'Revoke'}
                                      </button>
                                    ) : (
                                      <span
                                        className="vs-mono"
                                        style={{
                                          fontSize: '11.5px',
                                          color: 'var(--vs-ink-muted)',
                                        }}
                                      >
                                        Revoked
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : null}
                    </div>
                  );

                  if (isGuided) {
                    return (
                      <details
                        className="vs-disclosure"
                        open={Boolean(newlyMintedRawKey || mcpVerifyResult)}
                      >
                        <summary>
                          <div>
                            <strong style={{ fontSize: '13.5px' }}>
                              Connect Claude Desktop, Cursor, or Antigravity Directly to Your Workspace (MCP)
                            </strong>
                            <div
                              style={{
                                fontSize: '12px',
                                color: 'var(--vs-ink-secondary)',
                                marginTop: '2px',
                              }}
                            >
                              Included in your plan ({mcpCreditsRemaining.toLocaleString()} / {mcpCreditsLimit.toLocaleString()} monthly credits left) — click to mint a key or copy your 1-minute client setup.
                            </div>
                          </div>
                          <span className="vs-disclosure-meta">
                            Open /mcp Setup
                          </span>
                        </summary>
                        <div className="vs-disclosure-body">{mcpHubInner}</div>
                      </details>
                    );
                  }

                  return (
                    <div className="vs-card" style={{ padding: '18px' }}>
                      {mcpHubInner}
                    </div>
                  );
                })()
              )}
            </div>

            {/* M75: 1-Click Subscriber 25% Recurring Partner & Peer Share Hub */}
            <div id="vs-subscriber-partner-hub" style={{ marginTop: '16px' }}>
              {(() => {
                const referralBundle = buildSubscriberReferralBundle({
                  partnerSlug: partnerSlugInput,
                  planTier: data.profile.plan_tier,
                  destinationId: partnerDestId,
                });

                const partnerHubInner = (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        marginBottom: '12px',
                      }}
                    >
                      <div style={{ maxWidth: '640px' }}>
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <strong style={{ fontSize: '14px' }}>
                            25% Recurring Subscriber Referral Link
                          </strong>
                          <StatusBadge tone="pass">
                            90-DAY VS_REF · STRIPE SYNCED
                          </StatusBadge>
                          {partnerActivatedEmail ? (
                            <StatusBadge tone="pass">
                              {`PAYOUT ACTIVE · ${partnerActivatedEmail}`}
                            </StatusBadge>
                          ) : null}
                        </div>
                        <div
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--vs-ink-secondary)',
                            marginTop: '3px',
                            lineHeight: 1.5,
                          }}
                        >
                          {referralBundle.offsetBillSummary}
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <input
                          type="text"
                          value={partnerSlugInput}
                          onChange={(e) => setPartnerSlugInput(e.target.value)}
                          placeholder="Partner code"
                          aria-label="Workspace partner referral slug"
                          className="vs-input vs-mono"
                          style={{
                            width: '190px',
                            fontSize: '12px',
                            padding: '7px 10px',
                          }}
                        />
                        <button
                          type="button"
                          disabled={activatingPartnerLink}
                          onClick={() =>
                            void handleActivateSubscriberPartnerLink()
                          }
                          className="vs-btn"
                          style={{ padding: '7px 12px', fontSize: '12px' }}
                        >
                          {activatingPartnerLink
                            ? 'Activating...'
                            : partnerActivatedEmail
                              ? '✓ Partner Kit Sent'
                              : `✓ Activate Payout (${data.profile.email})`}
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        marginBottom: '10px',
                      }}
                    >
                      <span
                        className="vs-eyebrow"
                        style={{ color: 'var(--vs-ink-secondary)' }}
                      >
                        SHARE DESTINATION:
                      </span>
                      <div
                        role="group"
                        aria-label="Subscriber referral share destination"
                        className="vs-pill-group"
                      >
                        {SUBSCRIBER_REFERRAL_DESTINATIONS.map((dest) => (
                          <button
                            key={dest.id}
                            type="button"
                            className="vs-pill-btn vs-pill-btn-sm"
                            data-active={
                              partnerDestId === dest.id ? 'true' : 'false'
                            }
                            onClick={() => {
                              setPartnerDestId(dest.id);
                              setCopiedPartnerUrl(false);
                              setCopiedPartnerShareNote(false);
                            }}
                          >
                            {dest.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: '6px',
                        border: '1px solid var(--vs-border)',
                        background: 'var(--vs-surface-warm)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        marginBottom: '10px',
                      }}
                    >
                      <code
                        className="vs-mono"
                        style={{ fontSize: '12px', wordBreak: 'break-all' }}
                      >
                        {referralBundle.referralUrl}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyPartnerText(
                            referralBundle.referralUrl,
                            'url'
                          )
                        }
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '5px 11px', fontSize: '12px' }}
                      >
                        {copiedPartnerUrl
                          ? '✓ Referral URL Copied'
                          : 'Copy Referral URL'}
                      </button>
                    </div>

                    <div
                      style={{
                        padding: '11px 14px',
                        borderRadius: '6px',
                        border: '1px solid var(--vs-border)',
                        background: 'var(--vs-surface)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div style={{ flex: '1 1 420px' }}>
                        <div
                          className="vs-eyebrow"
                          style={{
                            marginBottom: '3px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          {`PEER FOUNDER / SLACK NOTE (${referralBundle.destinationLabel.toUpperCase()})`}
                        </div>
                        <div
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--vs-ink)',
                            lineHeight: 1.55,
                          }}
                        >
                          {referralBundle.peerShareNote.content}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyPartnerText(
                            referralBundle.peerShareNote.content,
                            'note'
                          )
                        }
                        className="vs-btn vs-btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '12px' }}
                      >
                        {copiedPartnerShareNote
                          ? '✓ Peer Note Copied'
                          : 'Copy Peer Share Note'}
                      </button>
                    </div>
                  </div>
                );

                if (isGuided) {
                  return (
                    <details
                      className="vs-disclosure"
                      open={Boolean(partnerActivatedEmail)}
                    >
                      <summary className="vs-disclosure-summary">
                        <div>
                          <strong style={{ fontSize: '13.5px' }}>
                            Earn 25% Recurring Commission — Cover Your Monthly Plan in 2–4 Peer Referrals
                          </strong>
                          <div
                            style={{
                              fontSize: '12px',
                              color: 'var(--vs-ink-secondary)',
                              marginTop: '2px',
                            }}
                          >
                            {referralBundle.offsetBillSummary}
                          </div>
                        </div>
                        <span className="vs-disclosure-pill">Partner Link</span>
                      </summary>
                      <div className="vs-disclosure-body">
                        {partnerHubInner}
                      </div>
                    </details>
                  );
                }

                return (
                  <div className="vs-card" style={{ padding: '18px' }}>
                    {partnerHubInner}
                  </div>
                );
              })()}
            </div>
            </div>
          </div>
        ) : null}
      </ThreeTabShell>
    </div>
  );
}

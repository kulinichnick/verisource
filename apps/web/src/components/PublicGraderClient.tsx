'use client';

import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import {
  buildPlainEnglishSiteDiagnosis,
  buildPublicAiPromptTeaser,
  getWebsitePlatformMeta,
  type ReadinessScanSummary,
  type RecommendedRemediationEnv,
} from '@verisource/core-geo';
import { MetricLedgerCell, StatusBadge } from '@verisource/ui';

function extractSafeGraderHostname(raw: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split(/[/?#]/)[0]
    ?.trim();
  if (!cleaned || cleaned.length < 4 || cleaned.length > 120) return null;
  if (
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
      cleaned
    )
  ) {
    return null;
  }
  return cleaned;
}

export function PublicGraderClient(): React.ReactElement {
  const [domainInput, setDomainInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReadinessScanSummary | null>(null);
  const [selectedPromptEnv, setSelectedPromptEnv] =
    useState<RecommendedRemediationEnv>('coding_agent');
  const [cached24h, setCached24h] = useState<boolean | null>(null);
  const [copiedScanLink, setCopiedScanLink] = useState(false);
  const [showEmailSummaryForm, setShowEmailSummaryForm] = useState(false);
  const [summaryEmailInput, setSummaryEmailInput] = useState('');
  const [sendingSummaryEmail, setSendingSummaryEmail] = useState(false);
  const [summaryEmailStatus, setSummaryEmailStatus] = useState<{
    tone: 'pass' | 'error';
    message: string;
  } | null>(null);
  const autoScannedRef = useRef(false);
  const copyResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function runScan(targetDomain: string, forceRefresh = false) {
    const trimmed = targetDomain.trim();
    if (!trimmed) {
      setError('Enter your website domain (for example, yourcompany.com).');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/grader', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: trimmed, forceRefresh }),
      });
      const data = (await res.json()) as ReadinessScanSummary & {
        cached24h?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok || data.error) {
        setError(data.message ?? 'Unable to scan that domain.');
      } else {
        const meta = getWebsitePlatformMeta(
          data.detectedPlatform ?? (data.isShopify ? 'shopify' : 'nextjs_custom')
        );
        setSelectedPromptEnv(meta.recommendedAiEnv);
        setSummaryEmailStatus(null);
        setResult(data);
        setCached24h(Boolean(data.cached24h));
      }
    } catch {
      setError('Network error while probing domain.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current) {
        clearTimeout(copyResetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (autoScannedRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const candidate = extractSafeGraderHostname(params.get('domain'));
    if (!candidate) return;
    autoScannedRef.current = true;
    setDomainInput(candidate);
    const el = document.getElementById('grader');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    void runScan(candidate);
  }, []);

  async function handleCopyScanLink() {
    if (!result) return;
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://verisource.dev';
    const shareUrl = `${origin}/?domain=${encodeURIComponent(
      result.hostname
    )}#grader`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopiedScanLink(true);
      if (copyResetTimerRef.current) {
        clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = setTimeout(() => {
        setCopiedScanLink(false);
      }, 2200);
    } catch {
      // Ignore clipboard permission denial
    }
  }

  async function handleSendEmailSummary(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    const cleanEmail = summaryEmailInput.trim();
    if (!cleanEmail) {
      setSummaryEmailStatus({
        tone: 'error',
        message: 'Enter your email address to receive this audit summary.',
      });
      return;
    }
    setSendingSummaryEmail(true);
    setSummaryEmailStatus(null);
    try {
      const res = await fetch('/api/grader/email-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: result.hostname,
          recipient_email: cleanEmail,
          env: selectedPromptEnv,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mode?: string;
        message?: string;
      };
      if (!res.ok || !data.ok) {
        setSummaryEmailStatus({
          tone: 'error',
          message: data.message ?? 'Unable to send audit summary right now.',
        });
      } else {
        setSummaryEmailStatus({
          tone: 'pass',
          message:
            data.mode === 'live_resend'
              ? `Sent your ${result.hostname} action plan & 1-Click AI Fix Prompt link to ${cleanEmail}.`
              : `Prepared your ${result.hostname} action plan & 1-Click AI Fix Prompt link for ${cleanEmail} (local preview mode).`,
        });
      }
    } catch {
      setSummaryEmailStatus({
        tone: 'error',
        message: 'Network error while sending email summary.',
      });
    } finally {
      setSendingSummaryEmail(false);
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runScan(domainInput);
  };

  const readabilityStatus = result?.crawlerReadability?.status ?? 'ssr_clean';
  const readabilityBadge =
    readabilityStatus === 'csr_js_trap'
      ? 'BLANK TO AI'
      : readabilityStatus === 'low_signal_bloat'
        ? 'NEEDS CLEANUP'
        : 'READABLE';
  const readabilityTone =
    readabilityStatus === 'csr_js_trap'
      ? 'critical'
      : readabilityStatus === 'low_signal_bloat'
        ? 'warn'
        : 'pass';

  const plainDiagnosis = result
    ? buildPlainEnglishSiteDiagnosis({
        brandName: result.brandName,
        hostname: result.hostname,
        visibilityScore: result.visibilityScore,
        accuracyScore: result.accuracyScore,
        robotsAiBotStatus: result.robotsAiBotStatus,
        llmsTxtStatus: result.llmsTxtStatus,
        agentsMdStatus: result.agentsMdStatus,
        jsonLdCount: result.jsonLdCount,
        isShopify: result.isShopify,
        shopifyMcpStatus: result.shopifyMcpStatus,
        crawlerReadability: result.crawlerReadability,
        hallucinationCount: result.samplePromptResult.hallucinationDetected
          ? 1
          : 0,
        brandMentionedInSample: result.samplePromptResult.brandMentioned,
        topRivals: result.samplePromptResult.competitorsMentioned,
      })
    : null;

  return (
    <div id="grader" className="vs-card" style={{ overflow: 'hidden' }}>
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--vs-border)',
          background: 'var(--vs-surface-subtle)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div>
          <div className="vs-eyebrow" style={{ color: 'var(--vs-ink)' }}>
            FREE AI SEARCH &amp; AGENT READINESS AUDIT (EASY-TO-USE ACTION PLAN)
          </div>
          <div
            style={{
              fontSize: '12.5px',
              color: 'var(--vs-ink-muted)',
              marginTop: '2px',
            }}
          >
            Enter your website to see why AI skips your business—and get a
            1-click prompt for your AI tool to fix it.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <StatusBadge tone="pass">NO ACCOUNT REQUIRED</StatusBadge>
          <StatusBadge>60-SECOND LIVE SCAN</StatusBadge>
        </div>
      </div>

      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--vs-border)',
        }}
      >
        <form onSubmit={handleSubmit} className="vs-scan-bar">
          <span className="vs-scan-prefix" aria-hidden="true">
            https://
          </span>
          <input
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="your-site.com"
            className="vs-scan-input"
            aria-label="Your website domain to audit"
          />
          <button
            type="submit"
            disabled={loading}
            className="vs-btn"
            style={{ padding: '10px 22px', flexShrink: 0 }}
          >
            {loading ? 'Scanning Site...' : 'Run Free AI Audit →'}
          </button>
        </form>
        <div
          style={{
            marginTop: '9px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px 14px',
            fontSize: '12px',
            color: 'var(--vs-ink-muted)',
          }}
        >
          <span>
            Read-only <code className="vs-mono">GET</code>/<code className="vs-mono">HEAD</code>{' '}
            check · <code className="vs-mono">/robots.txt</code> obeyed (
            <a
              href="/scanner"
              style={{ color: 'var(--vs-ink-secondary)', textDecoration: 'underline' }}
            >
              VerisourceScan spec
            </a>
            )
          </span>
          <span>
            Up to 5 pages free · 20 pages + full fix bundle in Console
          </span>
        </div>
      </div>

      {!result ? (
        <div
          style={{
            padding: '9px 20px',
            borderBottom: '1px solid var(--vs-border)',
            background: 'var(--vs-surface-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px 12px',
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
            <span
              className="vs-eyebrow"
              style={{ fontSize: '10.5px', marginRight: '4px' }}
            >
              OR TEST A LIVE BENCHMARK DOMAIN:
            </span>
            {(['stripe.com', 'linear.app', 'cal.com', 'shopify.com'] as const).map(
              (sampleHost) => (
                <button
                  key={sampleHost}
                  type="button"
                  disabled={loading}
                  className="vs-pill-btn vs-pill-btn-sm"
                  onClick={() => {
                    setDomainInput(sampleHost);
                    void runScan(sampleHost);
                  }}
                >
                  {sampleHost}
                </button>
              )
            )}
          </div>
          <span
            className="vs-mono"
            style={{ fontSize: '11px', color: 'var(--vs-ink-muted)' }}
          >
            Auto-detects Shopify · WordPress · Webflow · Wix · Next.js
          </span>
        </div>
      ) : null}

      {error ? (
        <div
          style={{
            padding: '12px 20px',
            background: 'var(--vs-crit-bg)',
            color: 'var(--vs-crit-fg)',
            borderBottom: '1px solid var(--vs-crit-border)',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      ) : null}

      {!result ? (
        <div
          className="vs-ledger-strip-4"
          style={{ background: 'var(--vs-surface-warm)' }}
        >
          <div style={{ padding: '16px 18px' }}>
            <div className="vs-eyebrow" style={{ marginBottom: '4px' }}>
              01 · DOES AI RECOMMEND YOU?
            </div>
            <div style={{ fontSize: '13px', color: 'var(--vs-ink-secondary)' }}>
              Checks whether ChatGPT, Perplexity, and Gemini name your business
              or send buyers to competitors instead.
            </div>
          </div>
          <div style={{ padding: '16px 18px' }}>
            <div className="vs-eyebrow" style={{ marginBottom: '4px' }}>
              02 · ARE YOUR PRICES RIGHT?
            </div>
            <div style={{ fontSize: '13px', color: 'var(--vs-ink-secondary)' }}>
              Spots where AI invents outdated prices, wrong policies, or
              missing services that cost you leads.
            </div>
          </div>
          <div style={{ padding: '16px 18px' }}>
            <div className="vs-eyebrow" style={{ marginBottom: '4px' }}>
              03 · CAN AI READ YOUR SITE?
            </div>
            <div style={{ fontSize: '13px', color: 'var(--vs-ink-secondary)' }}>
              Tests whether AI search bots are blocked by your firewall or
              stuck on blank JavaScript pages.
            </div>
          </div>
          <div style={{ padding: '16px 18px' }}>
            <div className="vs-eyebrow" style={{ marginBottom: '4px' }}>
              04 · 1-CLICK PROMPT FOR YOUR AI
            </div>
            <div style={{ fontSize: '13px', color: 'var(--vs-ink-secondary)' }}>
              Prepares one ready-made prompt you paste into Claude, ChatGPT,
              Antigravity, or Cursor to fix your site.
            </div>
          </div>
        </div>
      ) : (
        <>
          <div
            className="vs-ledger-strip-4"
            style={{ borderBottom: '1px solid var(--vs-border)' }}
          >
            <div>
              <MetricLedgerCell
                label="AI Visibility Score"
                value={result.visibilityScore}
                suffix="/ 100"
                tone={result.visibilityScore < 50 ? 'warn' : 'pass'}
                sublabel={`How often AI recommends ${result.brandName}`}
              />
            </div>
            <div>
              <MetricLedgerCell
                label="Price & Fact Accuracy"
                value={`${result.accuracyScore}%`}
                tone={result.accuracyScore < 80 ? 'critical' : 'pass'}
                sublabel={
                  result.samplePromptResult.hallucinationDetected
                    ? 'Wrong AI claim spotted in buyer check'
                    : 'No wrong pricing in sample check'
                }
              />
            </div>
            <div>
              <MetricLedgerCell
                label="Can AI Bots Read It?"
                value={readabilityBadge}
                tone={readabilityTone}
                sublabel={
                  result.crawlerReadability
                    ? `AI bots read ${result.crawlerReadability.visibleWordCount.toLocaleString('en-US')} words on homepage`
                    : 'Homepage text readability checked'
                }
              />
            </div>
            <div>
              <MetricLedgerCell
                label="AI Fact-Sheet Files"
                value={
                  result.agentsMdStatus === 'custom_enriched' &&
                  result.llmsTxtStatus === 'present' &&
                  result.jsonLdCount >= 2
                    ? 'COMPLETE'
                    : result.agentsMdStatus === 'default_boilerplate' ||
                        result.llmsTxtStatus === 'present' ||
                        result.jsonLdCount >= 1
                      ? 'PARTIAL'
                      : 'MISSING'
                }
                tone={
                  result.agentsMdStatus === 'custom_enriched' &&
                  result.llmsTxtStatus === 'present' &&
                  result.jsonLdCount >= 2
                    ? 'pass'
                    : result.agentsMdStatus === 'default_boilerplate' ||
                        result.llmsTxtStatus === 'present' ||
                        result.jsonLdCount >= 1
                      ? 'warn'
                      : 'critical'
                }
                sublabel={`Schema (${result.jsonLdCount}) · /llms.txt ${
                  result.llmsTxtStatus === 'present' ? 'live' : 'missing'
                } · /agents.md ${
                  result.agentsMdStatus === 'custom_enriched'
                    ? 'live'
                    : 'missing'
                }`}
              />
            </div>
          </div>

          <div style={{ padding: '20px' }}>
            {/* 1. Real Unbranded Buyer Question & Competitors AI Recommends FIRST */}
            <div
              style={{
                marginBottom: '18px',
                padding: '15px 16px',
                border: `1px solid ${
                  result.samplePromptResult.brandMentioned
                    ? 'var(--vs-border)'
                    : 'var(--vs-crit-border)'
                }`,
                borderRadius: '8px',
                background: result.samplePromptResult.brandMentioned
                  ? 'var(--vs-surface)'
                  : 'var(--vs-crit-bg)',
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
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                  <div className="vs-eyebrow">
                    REAL BUYER QUESTION CHECKED ON{' '}
                    {result.samplePromptResult.aiEngine.toUpperCase()} (1 OF 35+
                    IN CONSOLE)
                  </div>
                  <StatusBadge
                    tone={
                      result.samplePromptResult.brandMentioned
                        ? 'pass'
                        : 'critical'
                    }
                  >
                    {result.samplePromptResult.brandMentioned
                      ? `${result.brandName.toUpperCase()} RECOMMENDED`
                      : 'NOT RECOMMENDED'}
                  </StatusBadge>
                </div>
                {cached24h !== null ? (
                  <StatusBadge tone={cached24h ? 'neutral' : 'pass'}>
                    {cached24h ? '24H CACHE' : 'FRESH LIVE SCAN'}
                  </StatusBadge>
                ) : null}
              </div>

              <div
                style={{
                  fontWeight: 600,
                  fontSize: '14.5px',
                  marginBottom: '10px',
                }}
              >
                &ldquo;{result.samplePromptResult.promptText}&rdquo;
              </div>

              <div
                className="vs-grid-2"
                style={{
                  padding: '12px 14px',
                  border: '1px solid var(--vs-border)',
                  borderRadius: '6px',
                  background: 'var(--vs-surface-subtle)',
                  fontSize: '13px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, marginBottom: '4px' }}>
                    Competitors AI Recommends Instead / Alongside You:
                  </div>
                  <div style={{ color: 'var(--vs-ink-secondary)' }}>
                    {result.samplePromptResult.competitorsMentioned.join(
                      ' · '
                    ) || 'Category peers & review directories'}
                  </div>
                </div>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: '4px' }}>
                    Articles &amp; Threads AI Trusted (Full URLs in Console):
                  </div>
                  <div className="vs-mono" style={{ fontSize: '12px' }}>
                    {Array.from(
                      new Set(
                        result.samplePromptResult.citedSourceUrlsBlurred.map(
                          (u) => u.split('/••••••')[0] ?? u
                        )
                      )
                    ).map((rootHost, idx) => (
                      <div key={idx} style={{ marginBottom: '2px' }}>
                        {rootHost}/
                        <span className="vs-blur-token">
                          exact-source-path-redacted
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Plain-English Site Diagnosis: What Needs to Be Fixed & Why */}
            {plainDiagnosis ? (
              <div
                style={{
                  marginBottom: '18px',
                  border: '1px solid var(--vs-border)',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  background: 'var(--vs-surface)',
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
                      className="vs-eyebrow"
                      style={{ color: 'var(--vs-ink)', marginBottom: '2px' }}
                    >
                      SITE DIAGNOSIS &amp; ACTION PLAN · WHAT NEEDS TO BE FIXED ON{' '}
                      {result.hostname.toUpperCase()}
                    </div>
                    <strong style={{ fontSize: '14.5px' }}>
                      {plainDiagnosis.headline}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    {result.detectedPlatformLabel ? (
                      <StatusBadge>
                        {`PLATFORM: ${result.detectedPlatformLabel.toUpperCase()}`}
                      </StatusBadge>
                    ) : null}
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void runScan(result.hostname, true)}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                    >
                      {loading ? 'Scanning...' : '↻ Re-Scan Live'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyScanLink()}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                    >
                      {copiedScanLink ? '✓ Link Copied' : 'Share Audit Link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEmailSummaryForm((prev) => !prev);
                        setSummaryEmailStatus(null);
                      }}
                      className="vs-btn vs-btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '11.5px' }}
                    >
                      {showEmailSummaryForm
                        ? '− Hide Email Form'
                        : '✉ Email Plan to My Laptop'}
                    </button>
                  </div>
                </div>

                {showEmailSummaryForm ? (
                  <div
                    style={{
                      padding: '11px 16px',
                      borderBottom: '1px solid var(--vs-border)',
                      background: 'var(--vs-surface-subtle)',
                    }}
                  >
                    <form
                      onSubmit={(e) => void handleSendEmailSummary(e)}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--vs-ink-secondary)',
                        }}
                      >
                        On your phone? Send this diagnosis &amp; 1-Click AI
                        Prompt link to your inbox:
                      </span>
                      <input
                        type="email"
                        value={summaryEmailInput}
                        onChange={(e) => setSummaryEmailInput(e.target.value)}
                        placeholder="you@yourcompany.com"
                        aria-label="Email address to receive free audit action plan"
                        className="vs-input"
                        style={{
                          flex: '1 1 200px',
                          maxWidth: '280px',
                          minWidth: 0,
                          padding: '6px 10px',
                          fontSize: '12.5px',
                          fontFamily: 'var(--vs-sans)',
                        }}
                      />
                      <button
                        type="submit"
                        disabled={sendingSummaryEmail}
                        className="vs-btn"
                        style={{ padding: '7px 14px', fontSize: '12px' }}
                      >
                        {sendingSummaryEmail
                          ? 'Sending...'
                          : 'Send to My Inbox →'}
                      </button>
                    </form>
                    {summaryEmailStatus ? (
                      <div
                        style={{
                          marginTop: '6px',
                          fontSize: '12px',
                          color:
                            summaryEmailStatus.tone === 'pass'
                              ? 'var(--vs-pass-fg)'
                              : 'var(--vs-crit-fg)',
                        }}
                      >
                        {summaryEmailStatus.message}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div style={{ padding: '14px 16px' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    {plainDiagnosis.issues.map((item, idx) => (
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
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: '8px',
                            marginBottom: '5px',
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
                            lineHeight: 1.5,
                            marginBottom: '4px',
                          }}
                        >
                          <strong style={{ color: 'var(--vs-ink)' }}>
                            Why this costs you customers:
                          </strong>{' '}
                          {item.whyItMatters}
                        </div>
                        <div
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--vs-ink-secondary)',
                            lineHeight: 1.5,
                          }}
                        >
                          <strong style={{ color: 'var(--vs-ink)' }}>
                            How you fix it (no coding):
                          </strong>{' '}
                          {item.howToFixPlain}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {/* 3. Prominent 1-Click AI Fix Prompt Push + Collapsible Multi-Platform Preview */}
            {(() => {
              const detectedMeta = getWebsitePlatformMeta(
                result.detectedPlatform ??
                  (result.isShopify ? 'shopify' : 'nextjs_custom')
              );
              const promptTeaser = buildPublicAiPromptTeaser({
                brandName: result.brandName,
                hostname: result.hostname,
                targetEnv: selectedPromptEnv,
                robotsAiBotStatus: result.robotsAiBotStatus,
                llmsTxtStatus: result.llmsTxtStatus,
                agentsMdStatus: result.agentsMdStatus,
                jsonLdCount: result.jsonLdCount,
                isShopify: result.isShopify,
                hallucinationDetected:
                  result.samplePromptResult.hallucinationDetected,
              });

              return (
                <div
                  style={{
                    marginBottom: '14px',
                    border: '1px solid var(--vs-ink)',
                    borderRadius: '8px',
                    background: 'var(--vs-surface-warm)',
                    padding: '16px 18px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '14px',
                      marginBottom: '12px',
                    }}
                  >
                    <div style={{ maxWidth: '670px', minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '8px',
                          marginBottom: '5px',
                        }}
                      >
                        <span
                          className="vs-eyebrow"
                          style={{ color: 'var(--vs-ink)' }}
                        >
                          FIX &amp; MONITOR · CITED SOURCES + 35+ WEEKLY AI PROMPTS
                        </span>
                        <StatusBadge tone="pass">NO CODING NEEDED</StatusBadge>
                        <StatusBadge>
                          {`AUTO-DETECTED: ${detectedMeta.displayName.toUpperCase()}`}
                        </StatusBadge>
                      </div>
                      <strong
                        style={{
                          display: 'block',
                          fontSize: '15.5px',
                          marginBottom: '5px',
                        }}
                      >
                        {plainDiagnosis && plainDiagnosis.issueCount > 0
                          ? `See exact cited URLs, track 35+ weekly buyer prompts, and fix ${plainDiagnosis.issueCount} issue${
                              plainDiagnosis.issueCount === 1 ? '' : 's'
                            } on ${result.hostname}`
                          : `See exact cited URLs, generate vs.-Competitor pages & track 35+ buyer prompts for ${result.hostname}`}
                      </strong>
                      <div
                        style={{
                          fontSize: '13px',
                          color: 'var(--vs-ink-secondary)',
                          lineHeight: 1.55,
                        }}
                      >
                        {promptTeaser.whereToPasteLine}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                      <a
                        href={`/api/checkout?plan=pro_99&cycle=monthly&domain=${encodeURIComponent(
                          result.hostname
                        )}&env=${encodeURIComponent(selectedPromptEnv)}`}
                        className="vs-btn"
                      >
                        Start 7-Day Free Trial ($0 Today · $99/mo Pro) →
                      </a>
                      <a
                        href="https://buy.stripe.com/14A14m80n6KB7N5dpq5sA02"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="vs-btn vs-btn-secondary"
                      >
                        24h Done-For-You Fix ($149 · Code FOUNDING49 = $49) →
                      </a>
                      <a
                        href={`/api/checkout?plan=tripwire_19&cycle=one_time&domain=${encodeURIComponent(
                          result.hostname
                        )}&env=${encodeURIComponent(selectedPromptEnv)}`}
                        className="vs-btn vs-btn-secondary"
                      >
                        Or $19 One-Time Audit Pass
                      </a>
                      <Link
                        href={`/pricing?domain=${encodeURIComponent(
                          result.hostname
                        )}&env=${encodeURIComponent(selectedPromptEnv)}`}
                        className="vs-btn vs-btn-secondary"
                      >
                        Compare Plans ($49–$249/mo)
                      </Link>
                    </div>
                  </div>

                  {/* Collapsible Interactive Platform Switcher + Redacted Prompt Preview */}
                  <details className="vs-disclosure" style={{ background: 'var(--vs-surface)' }}>
                    <summary className="vs-disclosure-summary">
                      <div>
                        <strong style={{ fontSize: '13px', display: 'block' }}>
                          Preview 1-Click Fix Prompt for {detectedMeta.displayName} (6 platforms)
                        </strong>
                        <span
                          style={{
                            fontSize: '12px',
                            color: 'var(--vs-ink-secondary)',
                          }}
                        >
                          See the platform-tailored prompt structure before starting your $0 trial or $19 pass.
                        </span>
                      </div>
                      <span className="vs-disclosure-pill">Preview</span>
                    </summary>
                    <div className="vs-disclosure-body">
                      <div
                        className="vs-pill-group"
                        role="group"
                        aria-label="Preview AI prompt platform"
                        style={{ marginBottom: '10px' }}
                      >
                        <span
                          className="vs-mono"
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            color: 'var(--vs-ink-muted)',
                            marginRight: '2px',
                          }}
                        >
                          PREVIEW PROMPT FOR:
                        </span>
                        {(
                          [
                            ['coding_agent', 'Coding Agent (Cursor · Claude · Antigravity)'],
                            ['wordpress_cms', 'WordPress'],
                            ['webflow_cms', 'Webflow'],
                            ['wix_squarespace_framer', 'Wix · Squarespace · Framer'],
                            ['shopify_liquid', 'Shopify'],
                            ['chat_assistant', 'ChatGPT / Claude Web'],
                          ] as const
                        ).map(([envId, label]) => {
                          const active = selectedPromptEnv === envId;
                          return (
                            <button
                              key={envId}
                              type="button"
                              className="vs-pill-btn vs-pill-btn-sm"
                              data-active={active ? 'true' : 'false'}
                              onClick={() => setSelectedPromptEnv(envId)}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      <div
                        style={{
                          borderRadius: '6px',
                          overflow: 'hidden',
                          border: '1px solid var(--vs-border-strong)',
                          background: 'var(--vs-terminal)',
                        }}
                      >
                        <pre
                          className="vs-code-block"
                          style={{
                            borderRadius: 0,
                            padding: '12px 14px 8px 14px',
                            fontSize: '12px',
                            whiteSpace: 'pre-wrap',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          <code>{promptTeaser.visibleHeaderText}</code>
                        </pre>
                        <div
                          className="vs-mono"
                          style={{
                            padding: '0 14px 12px 14px',
                            fontSize: '11.5px',
                            lineHeight: 1.6,
                            color: '#A3A8B4',
                          }}
                        >
                          {promptTeaser.redactedPayloadLines.map((line, i) => (
                            <div
                              key={i}
                              className="vs-blur-token"
                              style={{
                                display: 'block',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {line}
                            </div>
                          ))}
                        </div>
                        <div
                          style={{
                            padding: '8px 14px',
                            borderTop: '1px solid rgba(255, 255, 255, 0.12)',
                            background: 'rgba(255, 255, 255, 0.04)',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            fontSize: '11.5px',
                            color: '#EAE8E1',
                          }}
                        >
                          <span>
                            Full copy-paste prompt + syntax-validated site files
                            &amp; Hosted Brand /mcp + Chrome WebMCP ready in Console
                            Step 02.
                          </span>
                          <span className="vs-mono" style={{ color: '#A7F3D0' }}>
                            $0.00 due today on 7-day trial
                          </span>
                        </div>
                      </div>
                    </div>
                  </details>
                </div>
              );
            })()}

            {/* 3B. Multi-Page Site Health, Broken Links & Dead Anchor Check */}
            {result.siteHealth ? (
              <div
                style={{
                  marginBottom: '14px',
                  padding: '13px 16px',
                  border: '1px solid var(--vs-border)',
                  borderRadius: '8px',
                  background: 'var(--vs-surface)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    marginBottom:
                      result.siteHealth.findings.length > 0 ? '10px' : '4px',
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
                    <span className="vs-eyebrow" style={{ color: 'var(--vs-ink)' }}>
                      MULTI-PAGE SITE HEALTH &amp; LINK VERIFIER
                    </span>
                    <StatusBadge
                      tone={
                        result.siteHealth.status === 'pass'
                          ? 'pass'
                          : result.siteHealth.status === 'warn'
                            ? 'warn'
                            : 'critical'
                      }
                    >
                      {result.siteHealth.status === 'pass'
                        ? `PASS · ${result.siteHealth.healthScore}/100`
                        : `${result.siteHealth.status.toUpperCase()} · ${result.siteHealth.findings.length} ISSUE(S)`}
                    </StatusBadge>
                  </div>
                  <span
                    className="vs-mono"
                    style={{ fontSize: '11.5px', color: 'var(--vs-ink-muted)' }}
                  >
                    {`${result.siteHealth.pagesScanned} page(s) · ${result.siteHealth.linksChecked} links · ${result.siteHealth.assetsChecked} assets`}
                  </span>
                </div>

                {result.siteHealth.findings.length > 0 ? (
                  <div style={{ display: 'grid', gap: '6px' }}>
                    {result.siteHealth.findings.slice(0, 4).map((f) => (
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
                        <span style={{ color: 'var(--vs-ink)' }}>{f.summary}</span>
                        <span style={{ color: 'var(--vs-ink-muted)' }}>
                          — {f.fixHint}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="vs-mono"
                    style={{ fontSize: '12px', color: 'var(--vs-pass-fg)' }}
                  >
                    ✓ {result.siteHealth.compactCliSummary}
                  </div>
                )}
              </div>
            ) : null}

            {/* 4. Optional Progressive Disclosure for Raw Bot & Developer Telemetry */}
            <details className="vs-disclosure">
              <summary className="vs-disclosure-summary">
                <div>
                  <strong style={{ fontSize: '13px', display: 'block' }}>
                    Technical Developer Details (AI Bot HTTP Status &amp; HTML
                    Readability)
                  </strong>
                  <span
                    style={{
                      fontSize: '12px',
                      color: 'var(--vs-ink-secondary)',
                    }}
                  >
                    Optional — raw crawler checks for engineers (already
                    summarized in your action plan above).
                  </span>
                </div>
                <span className="vs-disclosure-pill">Details</span>
              </summary>

              <div className="vs-disclosure-body">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: result.crawlerReadability ? '12px' : 0,
                  }}
                >
                  <span
                    className="vs-mono"
                    style={{
                      fontSize: '11.5px',
                      color: 'var(--vs-ink-muted)',
                      marginRight: '4px',
                    }}
                  >
                    LIVE AI BOT ACCESS:
                  </span>
                  {(
                    [
                      ['GPTBot', result.robotsAiBotStatus.GPTBot],
                      [
                        'OAI-SearchBot',
                        result.robotsAiBotStatus['OAI-SearchBot'],
                      ],
                      ['PerplexityBot', result.robotsAiBotStatus.PerplexityBot],
                      ['ClaudeBot', result.robotsAiBotStatus.ClaudeBot],
                    ] as const
                  ).map(([bot, allowed]) => (
                    <StatusBadge key={bot} tone={allowed ? 'pass' : 'critical'}>
                      {bot}: {allowed ? '200 ALLOWED' : '403 BLOCKED'}
                    </StatusBadge>
                  ))}
                  {result.robotsAiBotStatus.waf_blocked ? (
                    <StatusBadge tone="critical">
                      WAF CHALLENGE DETECTED
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="pass">NO WAF BLOCKS</StatusBadge>
                  )}
                  {result.isShopify ? (
                    <StatusBadge
                      tone={
                        result.shopifyMcpStatus === 'ucp_active'
                          ? 'pass'
                          : 'warn'
                      }
                    >
                      SHOPIFY:{' '}
                      {result.shopifyMcpStatus === 'ucp_active'
                        ? 'UCP /API/UCP/MCP'
                        : result.shopifyMcpStatus === 'legacy_mcp_active'
                          ? 'LEGACY /API/MCP'
                          : 'CATALOG FEED OFF'}
                    </StatusBadge>
                  ) : null}
                </div>

                {result.jsonLdReadiness ? (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: result.crawlerReadability ? '12px' : 0,
                    }}
                  >
                    <span
                      className="vs-mono"
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--vs-ink-muted)',
                        marginRight: '4px',
                      }}
                    >
                      3-PILLAR JSON-LD GRAPH:
                    </span>
                    <StatusBadge
                      tone={
                        result.jsonLdReadiness.hasEntityIdentity ? 'pass' : 'warn'
                      }
                    >
                      {`ENTITY: ${
                        result.jsonLdReadiness.hasEntityIdentity ? 'LIVE' : 'MISSING'
                      }`}
                    </StatusBadge>
                    <StatusBadge
                      tone={result.jsonLdReadiness.hasFaqPage ? 'pass' : 'warn'}
                    >
                      {result.jsonLdReadiness.hasFaqPage
                        ? `FAQPAGE: ${result.jsonLdReadiness.faqQuestionCount} Q&A`
                        : 'FAQPAGE: MISSING'}
                    </StatusBadge>
                    <StatusBadge
                      tone={
                        result.jsonLdReadiness.hasOfferOrPricing ? 'pass' : 'warn'
                      }
                    >
                      {`OFFER PRICING: ${
                        result.jsonLdReadiness.hasOfferOrPricing ? 'LIVE' : 'MISSING'
                      }`}
                    </StatusBadge>
                  </div>
                ) : null}

                {result.crawlerReadability ? (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '6px',
                      border: '1px solid var(--vs-border)',
                      background: 'var(--vs-surface-subtle)',
                      fontSize: '12.5px',
                      color: 'var(--vs-ink-secondary)',
                    }}
                  >
                    <strong style={{ color: 'var(--vs-ink)' }}>
                      Server HTML Readability:
                    </strong>{' '}
                    {result.crawlerReadability.summary}
                  </div>
                ) : null}
              </div>
            </details>
          </div>
        </>
      )}
    </div>
  );
}

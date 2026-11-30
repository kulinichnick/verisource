'use client';

import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { StatusBadge } from '@verisource/ui';

type AuthMethod = 'magic_link' | 'password';

function sanitizeRelativeNextHref(candidate: string | null): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (
    (!trimmed.startsWith('/dashboard') &&
      !trimmed.startsWith('/api/oauth/session-handoff')) ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('://') ||
    /[\r\n]/.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

function buildNextDashboardHref(): string {
  if (typeof window === 'undefined') return '/dashboard';
  const urlParams = new URLSearchParams(window.location.search);
  const explicitNext = sanitizeRelativeNextHref(urlParams.get('next'));
  if (explicitNext) return explicitNext;

  const nextParams = new URLSearchParams();
  for (const key of [
    'domain',
    'tab',
    'env',
    'upgraded',
    'trial',
    'credit_applied',
  ]) {
    const val = urlParams.get(key);
    if (val) nextParams.set(key, val);
  }
  const suffix = nextParams.toString() ? `?${nextParams.toString()}` : '';
  return `/dashboard${suffix}`;
}

export default function LoginPage(): React.ReactElement {
  const [authMethod, setAuthMethod] = useState<AuthMethod>('magic_link');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [pendingTokenHash, setPendingTokenHash] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const autoVerifiedHashRef = useRef(false);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hasLiveAuth = Boolean(supabaseUrl && supabaseAnonKey);

  async function completeTokenHashSignIn(tokenHash: string) {
    if (!supabaseUrl || !supabaseAnonKey) return;
    setVerifyingCode(true);
    setError(null);
    try {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'magiclink',
      });
      if (verifyErr || !data.session) {
        setError(
          verifyErr?.message ??
            'This sign-in link has expired or was already used. Request a fresh 6-digit code below.'
        );
        setPendingTokenHash(null);
        return;
      }
      document.cookie = `vs_access_token=${encodeURIComponent(
        data.session.access_token
      )}; Path=/; Max-Age=604800; SameSite=Lax`;
      window.location.href = buildNextDashboardHref();
    } catch {
      setError('Unable to verify sign-in link. Enter your 6-digit code or request a new one.');
    } finally {
      setVerifyingCode(false);
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined' || !hasLiveAuth) return;
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get('email')?.trim() ?? '';
    if (emailParam && !email) {
      setEmail(emailParam);
    }
    const tokenHash = params.get('token_hash')?.trim() ?? '';
    if (!tokenHash || autoVerifiedHashRef.current) return;
    setPendingTokenHash(tokenHash);

    // Avoid auto-consuming single-use tokens during headless bot link scans or browser prerendering
    const isPrerender =
      (document as Document & { prerendering?: boolean }).prerendering === true;
    if (navigator.webdriver || isPrerender) {
      return;
    }
    autoVerifiedHashRef.current = true;
    void completeTokenHashSignIn(tokenHash);
  }, [hasLiveAuth]);

  const handleVerifyOtpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOtp = otpCode.trim().replace(/\s+/g, '');
    if (!/^[0-9]{6,8}$/.test(cleanedOtp)) {
      setError('Enter the 6-digit verification code from your email.');
      return;
    }
    if (!hasLiveAuth || !supabaseUrl || !supabaseAnonKey) {
      document.cookie = 'vs_mock_session=owner; Path=/; SameSite=Lax';
      window.location.href = buildNextDashboardHref();
      return;
    }

    setVerifyingCode(true);
    setError(null);
    try {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      const cleanEmail = email.trim().toLowerCase();
      let session = (
        await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: cleanedOtp,
          type: 'email',
        })
      ).data.session;

      if (!session) {
        const fallback = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: cleanedOtp,
          type: 'magiclink',
        });
        if (fallback.error || !fallback.data.session) {
          setError(
            fallback.error?.message ??
              'Invalid or expired 6-digit code. Check your email or request a new code.'
          );
          return;
        }
        session = fallback.data.session;
      }

      document.cookie = `vs_access_token=${encodeURIComponent(
        session.access_token
      )}; Path=/; Max-Age=604800; SameSite=Lax`;
      window.location.href = buildNextDashboardHref();
    } catch {
      setError('Unable to verify code right now. Please try again.');
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextHref = buildNextDashboardHref();

    if (!hasLiveAuth) {
      document.cookie = 'vs_mock_session=owner; Path=/; SameSite=Lax';
      window.location.href = nextHref;
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient(supabaseUrl!, supabaseAnonKey!);

      if (authMethod === 'password') {
        const { data: signInData, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
        if (signInError || !signInData.session) {
          setError(
            signInError?.message ??
              'Invalid email or password. Use Magic Link if you have not set a password yet.'
          );
        } else {
          document.cookie = `vs_access_token=${encodeURIComponent(
            signInData.session.access_token
          )}; Path=/; Max-Age=604800; SameSite=Lax`;
          window.location.href = nextHref;
        }
        return;
      }

      const magicRes = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          nextPath: nextHref,
        }),
      });
      const magicJson = (await magicRes.json().catch(() => ({}))) as {
        ok?: boolean;
        fallbackToClientOtp?: boolean;
        message?: string;
      };

      if (magicJson.ok) {
        setSent(true);
        return;
      }

      if (!magicJson.fallbackToClientOtp && !magicRes.ok) {
        setError(
          magicJson.message ??
            'Unable to send sign-in link right now. Please try again.'
        );
        return;
      }

      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}${nextHref}`,
        },
      });
      if (otpError) {
        setError(otpError.message);
      } else {
        setSent(true);
      }
    } catch {
      setError('Unable to authenticate right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="vs-container"
      style={{ paddingTop: '56px', paddingBottom: '56px', maxWidth: '480px' }}
    >
      <div className="vs-card" style={{ padding: '32px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '16px',
          }}
        >
          <StatusBadge tone="pass">SUBSCRIBER ADMIN CONSOLE</StatusBadge>
          {!hasLiveAuth ? (
            <StatusBadge tone="warn">LOCAL DEV AUTH</StatusBadge>
          ) : null}
        </div>

        <h1
          style={{
            margin: '0 0 8px 0',
            fontSize: '25px',
            letterSpacing: '-0.025em',
          }}
        >
          Sign in to your Console
        </h1>
        <p
          style={{
            margin: '0 0 20px 0',
            fontSize: '13.5px',
            lineHeight: 1.55,
            color: 'var(--vs-ink-secondary)',
          }}
        >
          Access your private 3-Step Admin Console, multi-engine citation
          tracking, 1-Click AI Fix Prompts, white-label client briefs, and{' '}
          <code className="vs-mono">/mcp</code> Bearer keys.
        </p>

        {hasLiveAuth ? (
          <div
            role="group"
            aria-label="Sign-in method"
            className="vs-pill-group"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
              marginBottom: '18px',
            }}
          >
            <button
              type="button"
              className="vs-pill-btn"
              data-active={authMethod === 'magic_link' ? 'true' : 'false'}
              onClick={() => {
                setAuthMethod('magic_link');
                setError(null);
              }}
            >
              1-Click Email Link
            </button>
            <button
              type="button"
              className="vs-pill-btn"
              data-active={authMethod === 'password' ? 'true' : 'false'}
              onClick={() => {
                setAuthMethod('password');
                setSent(false);
                setError(null);
              }}
            >
              Email &amp; Password
            </button>
          </div>
        ) : null}

        {pendingTokenHash && !sent ? (
          <div
            style={{
              padding: '16px',
              background: 'var(--vs-surface-subtle)',
              border: '1px solid var(--vs-border)',
              borderRadius: '6px',
              marginBottom: '16px',
            }}
          >
            <p
              style={{
                margin: '0 0 12px 0',
                fontSize: '13.5px',
                lineHeight: 1.5,
                color: 'var(--vs-ink)',
              }}
            >
              {verifyingCode
                ? 'Completing your secure sign-in...'
                : 'Click once below to finish signing into your Console workspace.'}
            </p>
            {error ? (
              <div
                style={{
                  color: 'var(--vs-crit-fg)',
                  fontSize: '12.5px',
                  marginBottom: '12px',
                  padding: '8px 10px',
                  background: 'var(--vs-crit-bg)',
                  border: '1px solid var(--vs-crit-border)',
                  borderRadius: '5px',
                }}
              >
                {error}
              </div>
            ) : null}
            <button
              type="button"
              disabled={verifyingCode}
              className="vs-btn"
              style={{ width: '100%' }}
              onClick={() => void completeTokenHashSignIn(pendingTokenHash)}
            >
              {verifyingCode ? 'Signing In...' : 'Complete 1-Click Sign-In →'}
            </button>
          </div>
        ) : sent ? (
          <div>
            <div
              style={{
                padding: '14px 16px',
                background: 'var(--vs-pass-bg)',
                border: '1px solid var(--vs-pass-border)',
                color: 'var(--vs-pass-fg)',
                borderRadius: '6px',
                fontSize: '13px',
                lineHeight: 1.5,
                marginBottom: '14px',
              }}
            >
              Sent a 6-digit sign-in code and link to <strong>{email}</strong>.
              Enter the code below to stay in this tab, or click the link in
              your inbox.
            </div>

            <form onSubmit={handleVerifyOtpCode}>
              <label
                style={{
                  display: 'block',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  marginBottom: '6px',
                }}
              >
                6-Digit Verification Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="vs-input vs-mono"
                style={{
                  marginBottom: '12px',
                  letterSpacing: '0.18em',
                  fontSize: '16px',
                  textAlign: 'center',
                }}
              />

              {error ? (
                <div
                  style={{
                    color: 'var(--vs-crit-fg)',
                    fontSize: '12.5px',
                    marginBottom: '12px',
                    padding: '8px 10px',
                    background: 'var(--vs-crit-bg)',
                    border: '1px solid var(--vs-crit-border)',
                    borderRadius: '5px',
                  }}
                >
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={verifyingCode}
                className="vs-btn"
                style={{ width: '100%', marginBottom: '10px' }}
              >
                {verifyingCode
                  ? 'Verifying Code...'
                  : 'Verify 6-Digit Code & Enter →'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setOtpCode('');
                  setError(null);
                }}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  padding: '6px 0',
                  fontSize: '12.5px',
                  color: 'var(--vs-ink-secondary)',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                Use a different email or resend code
              </button>
            </form>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label
              style={{
                display: 'block',
                fontSize: '12.5px',
                fontWeight: 600,
                marginBottom: '6px',
              }}
            >
              Subscriber or Agency Email
            </label>
            <input
              type="email"
              required={hasLiveAuth}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@yourcompany.com"
              className="vs-input"
              style={{ marginBottom: '12px', fontFamily: 'var(--vs-sans)' }}
            />

            {hasLiveAuth && authMethod === 'password' ? (
              <>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="vs-input"
                  style={{ marginBottom: '12px', fontFamily: 'var(--vs-sans)' }}
                />
              </>
            ) : null}

            {error ? (
              <div
                style={{
                  color: 'var(--vs-crit-fg)',
                  fontSize: '12.5px',
                  marginBottom: '12px',
                  padding: '8px 10px',
                  background: 'var(--vs-crit-bg)',
                  border: '1px solid var(--vs-crit-border)',
                  borderRadius: '5px',
                }}
              >
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="vs-btn"
              style={{ width: '100%' }}
            >
              {loading
                ? 'Authenticating...'
                : !hasLiveAuth
                  ? 'Enter Local Developer Console →'
                  : authMethod === 'password'
                    ? 'Sign In to Console →'
                    : 'Email Me a Sign-In Link →'}
            </button>
          </form>
        )}

        <div
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--vs-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <Link
            href="/pricing"
            className="vs-btn vs-btn-secondary"
            style={{ width: '100%', textAlign: 'center' }}
          >
            Need a Console Plan? Start 7-Day Free Trial ($0 Today) →
          </Link>
          <Link
            href="/#grader"
            style={{
              textAlign: 'center',
              fontSize: '12.5px',
              color: 'var(--vs-ink-secondary)',
              textDecoration: 'underline',
              marginTop: '4px',
            }}
          >
            Or run a free limited audit on your website first
          </Link>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect } from 'react';

export function AuditViewTracker(props: {
  slug: string;
  domain: string;
  initialViews?: number;
}): React.ReactElement {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ((document as Document & { prerendering?: boolean }).prerendering) return;

    const storageKey = `vs_viewed_${props.slug}`;
    try {
      if (window.sessionStorage.getItem(storageKey)) return;
      window.sessionStorage.setItem(storageKey, '1');
    } catch {
      // Proceed even if sessionStorage is restricted
    }

    void fetch('/api/audit-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: props.slug }),
    }).catch(() => {
      // Ignore offline/network telemetry failures
    });
  }, [props.slug]);

  return (
    <div
      className="vs-mono"
      style={{
        fontSize: '12.5px',
        color: 'var(--vs-ink-muted)',
        marginTop: '5px',
      }}
    >
      Website: {props.domain}
    </div>
  );
}

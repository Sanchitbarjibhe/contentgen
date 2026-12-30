'use client';
// components/ConsentBanner.tsx  (HookTos AI — v1)
// Minimal cookie banner that drives Google Consent Mode v2.
// Styled to match the HookTos dark glass theme (Tailwind v4).

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ANALYTICS_CONSENT_KEY, updateAnalyticsConsent } from '@hooktos/ui/gtag';
import { webPath } from '@hooktos/config/site';
import { SUPPORT_EMAIL } from '@/lib/seo/config';

export default function ConsentBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(ANALYTICS_CONSENT_KEY)) setShow(true);
    } catch {
      setShow(true);
    }
  }, []);

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900/90 p-4 text-sm text-slate-200 shadow-xl backdrop-blur"
    >
      <p>
        We use essential browser storage and, if enabled, analytics to improve HookTos AI.
        Read our{' '}
        <Link href={webPath("/cookie-policy")} className="underline">Cookie Policy</Link> and{' '}
        <Link href={webPath("/privacy-policy")} className="underline">Privacy Policy</Link>. Questions?{' '}
        <a href={`mailto:${SUPPORT_EMAIL}?subject=Privacy%20question`} className="underline">
          {SUPPORT_EMAIL}
        </a>
        .
      </p>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => { updateAnalyticsConsent(true); setShow(false); }}
          className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white hover:bg-purple-500"
        >
          Accept
        </button>
        <button
          onClick={() => { updateAnalyticsConsent(false); setShow(false); }}
          className="rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800"
        >
          Decline
        </button>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";

const CONSENT_KEY = "ionyx_cookie_consent";
type ConsentState = "pending" | "essential" | "accepted";

export default function CookieConsent() {
  const [consent, setConsent] = useState<ConsentState>("pending");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(CONSENT_KEY);
      if (stored === "accepted" || stored === "essential") {
        setConsent(stored);
      }
    } catch {
      setConsent("essential");
    }
  }, []);

  const choose = (choice: "accepted" | "essential") => {
    try {
      localStorage.setItem(CONSENT_KEY, choice);
      window.dispatchEvent(new Event("cookie-consent-change"));
    } catch {
      // ignore storage errors
    }
    setConsent(choice);
  };

  return (
    <>
      {consent === "accepted" && (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      )}

      {mounted && consent === "pending" && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label="Cookie and analytics preferences"
          className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 rounded-[20px] p-5 bg-surface-elevated backdrop-blur-[20px] border border-border-mid text-text shadow-cookie"
          style={{
            marginBottom: "env(safe-area-inset-bottom)",
          }}
        >
          <p className="font-serif text-base font-semibold text-heading mb-1">
            Privacy &amp; Analytics Preferences
          </p>
          <p className="text-xs text-text/85 leading-relaxed mb-4">
            We use essential cookies for sign-in and cart. Optional analytics
            (Vercel Analytics &amp; Speed Insights) help improve performance and
            remain off unless you accept.{" "}
            <Link
              href="/privacy"
              className="underline text-heading hover:text-text"
            >
              Privacy Policy
            </Link>
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => choose("essential")}
              className="flex-1 min-h-[40px] px-4 py-2 rounded-[12px] border border-border-strong bg-surface-glass-soft hover:bg-surface-glass-strong text-text text-xs font-semibold transition"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => choose("accepted")}
              className="flex-1 min-h-[40px] px-4 py-2 rounded-[12px] bg-btn-primary hover:bg-btn-primary-hover text-btn-primary-fg text-xs font-bold transition"
            >
              Accept Analytics
            </button>
          </div>
        </div>
      )}
    </>
  );
}

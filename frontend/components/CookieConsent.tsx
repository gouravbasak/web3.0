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
          className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 rounded-[20px] p-5 bg-[rgba(59,44,30,0.92)] backdrop-blur-[20px] border border-[rgba(244,217,160,0.3)] text-[#F7EFE3] shadow-[0_24px_48px_rgba(24,15,7,0.5)]"
          style={{
            marginBottom: "env(safe-area-inset-bottom)",
          }}
        >
          <p className="font-serif text-base font-semibold text-[#F4D9A0] mb-1">
            Privacy &amp; Analytics Preferences
          </p>
          <p className="text-xs text-[#F7EFE3]/85 leading-relaxed mb-4">
            We use essential cookies for sign-in and cart. Optional analytics
            (Vercel Analytics &amp; Speed Insights) help improve performance and
            remain off unless you accept.{" "}
            <Link
              href="/privacy"
              className="underline text-[#F4D9A0] hover:text-[#F7EFE3]"
            >
              Privacy Policy
            </Link>
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => choose("essential")}
              className="flex-1 min-h-[40px] px-4 py-2 rounded-[12px] border border-[rgba(244,217,160,0.35)] bg-[rgba(244,217,160,0.08)] hover:bg-[rgba(244,217,160,0.16)] text-[#F7EFE3] text-xs font-semibold transition"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => choose("accepted")}
              className="flex-1 min-h-[40px] px-4 py-2 rounded-[12px] bg-[#C8792C] hover:bg-[#D68536] text-[#23170D] text-xs font-bold transition"
            >
              Accept Analytics
            </button>
          </div>
        </div>
      )}
    </>
  );
}

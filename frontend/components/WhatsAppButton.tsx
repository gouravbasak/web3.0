"use client";

import React, { useEffect, useState } from "react";

const CONSENT_KEY = "ionyx_cookie_consent";

export default function WhatsAppButton() {
  const [showTooltip, setShowTooltip] = useState(false);
  const [isShrunk, setIsShrunk] = useState(false);
  const [consentBannerOpen, setConsentBannerOpen] = useState(false);

  const phoneNumber = "917583998120";
  const defaultMessage = encodeURIComponent(
    "Hi IONYX Store! I am browsing your website and have a question about placing an order."
  );
  const whatsappUrl = `https://wa.me/${phoneNumber}?text=${defaultMessage}`;

  useEffect(() => {
    const syncConsent = () => {
      try {
        const stored = localStorage.getItem(CONSENT_KEY);
        setConsentBannerOpen(stored !== "accepted" && stored !== "essential");
      } catch {
        setConsentBannerOpen(false);
      }
    };
    syncConsent();
    window.addEventListener("cookie-consent-change", syncConsent);
    window.addEventListener("storage", syncConsent);
    return () => {
      window.removeEventListener("cookie-consent-change", syncConsent);
      window.removeEventListener("storage", syncConsent);
    };
  }, []);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      if (currentY > 120 && currentY > lastY + 4) {
        setIsShrunk(true);
      } else if (currentY < lastY - 4 || currentY <= 120) {
        setIsShrunk(false);
      }
      lastY = currentY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Avoid overlapping the Cookie Consent dialog on small mobile screens
  if (consentBannerOpen) {
    return null;
  }

  return (
    <aside
      aria-label="WhatsApp Support"
      className="fixed z-40 flex items-center gap-3"
      style={{
        bottom: "max(1.25rem, env(safe-area-inset-bottom))",
        right: "max(1.25rem, env(safe-area-inset-right))",
      }}
    >
      {/* Frosted Mocha Glass Tooltip on Desktop Hover */}
      <div
        className={`hidden sm:block transition-all duration-300 origin-right ${
          showTooltip
            ? "opacity-100 scale-100"
            : "opacity-0 scale-95 pointer-events-none"
        }`}
      >
        <div className="liquid-glass-pill text-[#F7EFE3] text-xs font-medium py-2.5 px-4 rounded-[14px] shadow-[0_14px_30px_rgba(35,23,13,0.42)] whitespace-nowrap flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#C8792C] animate-pulse" />
          <span>Need help? Chat with us on WhatsApp</span>
        </div>
      </div>

      {/* Floating WhatsApp Button in Burnt Amber (zero green) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        aria-label="Chat with IONYX Store on WhatsApp"
        className={`amber-shine-btn group relative flex items-center justify-center rounded-full bg-[#C8792C] hover:bg-[#D68536] text-[#23170D] border border-[rgba(244,217,160,0.42)] shadow-[0_14px_32px_rgba(24,15,7,0.45)] transition-all duration-300 hover:scale-105 active:scale-95 ${
          isShrunk
            ? "w-11 h-11 sm:w-14 sm:h-14"
            : "w-12 h-12 sm:w-14 sm:h-14"
        }`}
      >
        {/* Subtle ambient amber pulse */}
        <span
          aria-hidden="true"
          className="absolute -inset-1.5 rounded-full bg-[#C8792C]/28 animate-ping -z-10 group-hover:opacity-0 [animation-duration:2.8s]"
        />

        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className={`relative z-10 transition-all duration-300 ${
            isShrunk ? "w-5 h-5 sm:w-7 sm:h-7" : "w-6 h-6 sm:w-7 sm:h-7"
          }`}
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.98-1.408A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm4.99 14.153c-.208.583-1.037 1.077-1.637 1.205-.412.088-.95.158-2.766-.595-2.322-.962-3.818-3.327-3.935-3.48-.112-.158-.94-1.25-.94-2.384 0-1.134.595-1.69.807-1.922.213-.233.465-.291.62-.291.155 0 .31.002.445.01.144.007.337-.055.526.4.195.467.666 1.623.725 1.741.058.118.098.256.02.41-.078.158-.117.256-.233.393-.117.137-.246.306-.352.41-.116.118-.238.246-.102.48.136.233.606 1 .1.299 1.618.89 1.152 1.644 1.508 1.877.233.136.37.118.506-.039.136-.157.583-.68.739-.913.155-.233.31-.194.524-.116.213.078 1.357.64 1.59.756.233.117.388.175.446.272.059.098.059.564-.149 1.147z"
            clipRule="evenodd"
          />
        </svg>
      </a>
    </aside>
  );
}

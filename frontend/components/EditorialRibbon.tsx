"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Sparkles } from "lucide-react";

const WORDS = [
  "Certified Fast Power",
  "Pro Audio Gear",
  "Liquid Glass Craft",
  "1-Year Official Warranty",
  "24-Hour Express Dispatch",
  "Curated Essentials",
];

export default function EditorialRibbon() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  // Subtle horizontal scroll-linked counter-drift
  const xForward = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);
  const xReverse = useTransform(scrollYProgress, [0, 1], ["4%", "-4%"]);

  return (
    <section
      ref={ref}
      aria-label="IONYX craftsmanship highlights"
      className="relative w-full py-10 sm:py-14 overflow-x-clip border-b border-[rgba(244,217,160,0.16)] bg-[linear-gradient(180deg,rgba(59,44,30,0.55)_0%,rgba(91,70,50,0.22)_50%,rgba(59,44,30,0.55)_100%)]"
    >
      {/* Subtle amber ambient band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-24 bg-[radial-gradient(ellipse_60%_100%_at_50%_50%,rgba(200,121,44,0.2),transparent_75%)] blur-2xl"
      />

      <div className="space-y-3 relative z-10 select-none">
        {/* Track 1 — Champagne Serif Display */}
        <div className="overflow-hidden">
          <motion.div
            style={{ x: xForward }}
            className="flex items-center gap-8 sm:gap-12 whitespace-nowrap will-change-transform justify-center"
          >
            {[...WORDS, ...WORDS].map((phrase, idx) => (
              <span
                key={`f-${idx}`}
                className="inline-flex items-center gap-8 sm:gap-12"
              >
                <span className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-[#F4D9A0]/88">
                  {phrase}
                </span>
                <Sparkles
                  aria-hidden="true"
                  className="h-4 w-4 sm:h-5 sm:w-5 text-[#C8792C] shrink-0"
                />
              </span>
            ))}
          </motion.div>
        </div>

        {/* Track 2 — Fine Outlined Uppercase Micro-Track */}
        <div className="overflow-hidden">
          <motion.div
            style={{ x: xReverse }}
            className="flex items-center gap-8 sm:gap-10 whitespace-nowrap will-change-transform justify-center"
          >
            {[...WORDS.slice().reverse(), ...WORDS.slice().reverse()].map(
              (phrase, idx) => (
                <span
                  key={`r-${idx}`}
                  className="inline-flex items-center gap-8 sm:gap-10"
                >
                  <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-[#F4D9A0]/72">
                    {phrase}
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full bg-[#C8792C]/85"
                  />
                </span>
              )
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

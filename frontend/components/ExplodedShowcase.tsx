"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ShieldCheck, Cpu, Flame, Sparkles } from "lucide-react";
import { getValidImageUrl } from "@/lib/getImageUrl";
import { useCurrency } from "@/app/context/CurrencyContext";
import { WARM_BLUR_DATA_URL } from "@/components/motion/blurPlaceholder";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

/* ============================================================================
 * FRAME SEQUENCE CONFIGURATION
 * Drop rendered WebP frames into: frontend/public/frames/charger/
 * Named: frame-0001.webp ... frame-0120.webp
 * If frame-0001.webp is absent, the 4-layer GSAP cutaway renders automatically.
 * ========================================================================== */
export const FRAMES_PATH = "/frames/charger";
export const FRAME_COUNT = 120;
export const FRAME_PREFIX = "frame-";
export const FRAME_EXT = ".webp";
const COARSE_STEP = 8;

export type ShowcaseProduct = {
  _id: string;
  title: string;
  price: number;
  mrp?: number;
  brand?: string;
  category?: string;
  images?: string[];
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function bandOpacity(
  p: number,
  inStart: number,
  inEnd: number,
  outStart: number,
  outEnd: number
): number {
  if (p <= inStart || p >= outEnd) return 0;
  if (p < inEnd) return easeOutCubic((p - inStart) / Math.max(0.0001, inEnd - inStart));
  if (p > outStart) return easeOutCubic((outEnd - p) / Math.max(0.0001, outEnd - outStart));
  return 1;
}

/** 0 when assembled (0% & 90-100%), peaks smoothly at 1 around 45-68%. */
function explodeFactor(p: number): number {
  if (p <= 0.1) return 0;
  if (p >= 0.91) return 0;
  if (p < 0.34) return easeOutCubic((p - 0.1) / 0.24);
  if (p > 0.72) return easeOutCubic((0.91 - p) / 0.19);
  return 1;
}

/** Subtle rotation capped at 22 deg (under the 25 deg spec limit). */
function tiltAngleDeg(p: number): number {
  return Math.sin(clamp01(p) * Math.PI) * 22;
}

function padFrame(index1Based: number): string {
  return String(index1Based).padStart(4, "0");
}

function buildFrameUrl(index1Based: number): string {
  return `${FRAMES_PATH}/${FRAME_PREFIX}${padFrame(index1Based)}${FRAME_EXT}`;
}

export default function ExplodedShowcase({
  product,
}: {
  product?: ShowcaseProduct | null;
}) {
  const { formatPrice } = useCurrency();

  const runwayRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const posterWrapRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // 4-layer fallback refs (direct DOM transforms = zero React re-renders per frame)
  const stackRef = useRef<HTMLDivElement>(null);
  const layerShellRef = useRef<HTMLDivElement>(null);
  const layerChipRef = useRef<HTMLDivElement>(null);
  const layerCoilRef = useRef<HTMLDivElement>(null);
  const layerBaseRef = useRef<HTMLDivElement>(null);
  const interlayerGlow1Ref = useRef<HTMLDivElement>(null);
  const interlayerGlow2Ref = useRef<HTMLDivElement>(null);
  const interlayerGlow3Ref = useRef<HTMLDivElement>(null);
  const stageHaloRef = useRef<HTMLDivElement>(null);

  // Story beat refs
  const beatIntroRef = useRef<HTMLDivElement>(null);
  const beatShellRef = useRef<HTMLDivElement>(null);
  const beatChipRef = useRef<HTMLDivElement>(null);
  const beatCoilRef = useRef<HTMLDivElement>(null);
  const beatOutroRef = useRef<HTMLDivElement>(null);

  // Mobile stacked label refs
  const mobileLabelShellRef = useRef<HTMLDivElement>(null);
  const mobileLabelChipRef = useRef<HTMLDivElement>(null);
  const mobileLabelCoilRef = useRef<HTMLDivElement>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [framesReady, setFramesReady] = useState(false);
  const [useCanvasMode, setUseCanvasMode] = useState(false);

  const framesRef = useRef<(HTMLImageElement | null)[]>([]);
  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);

  const posterSrc = getValidImageUrl(product?.images?.[0], product?.category);
  const productHref = product?._id ? `/products/${product._id}` : "/products";
  const productPrice = product?.price;
  const productMrp = product?.mrp;
  const productTitle = product?.title || "IONYX Flagship Core";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Lazy frame probe + progressive coarse-then-fine preloading
  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    const section = runwayRef.current;
    if (!section) return;

    let cancelled = false;
    let started = false;

    const loadSingleFrame = (idx: number): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (cancelled) return resolve(null);
        const img = new window.Image();
        img.decoding = "async";
        img.onload = () => {
          if (!cancelled) {
            framesRef.current[idx] = img;
          }
          resolve(img);
        };
        img.onerror = () => resolve(null);
        img.src = buildFrameUrl(idx + 1);
      });

    const startPreloading = async () => {
      if (started || cancelled) return;
      started = true;

      framesRef.current = new Array(FRAME_COUNT).fill(null);

      // Probe first frame; if missing (404), stay seamlessly in 4-layer GSAP mode
      const first = await loadSingleFrame(0);
      if (!first || cancelled) {
        setUseCanvasMode(false);
        return;
      }

      setUseCanvasMode(true);
      setFramesReady(true);

      // Pass 1: coarse keyframes (every 8th frame) for immediate smooth scrubbing
      const coarseIndices: number[] = [];
      for (let i = COARSE_STEP; i < FRAME_COUNT; i += COARSE_STEP) {
        coarseIndices.push(i);
      }
      if (coarseIndices[coarseIndices.length - 1] !== FRAME_COUNT - 1) {
        coarseIndices.push(FRAME_COUNT - 1);
      }
      await Promise.all(coarseIndices.map(loadSingleFrame));

      // Pass 2: fill in remaining frames in gentle batches of 6
      const remaining: number[] = [];
      const coarseSet = new Set([0, ...coarseIndices]);
      for (let i = 1; i < FRAME_COUNT; i++) {
        if (!coarseSet.has(i)) remaining.push(i);
      }

      for (let b = 0; b < remaining.length; b += 6) {
        if (cancelled) break;
        const batch = remaining.slice(b, b + 6);
        await Promise.all(batch.map(loadSingleFrame));
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startPreloading();
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(section);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [reducedMotion]);

  // GSAP ScrollTrigger + viewport-gated, frame-rate-independent rAF render loop
  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    const runway = runwayRef.current;
    if (!runway) return;

    let isVisible = true;
    let isCompact = window.innerWidth < 768;
    const onResize = () => {
      isCompact = window.innerWidth < 768;
    };
    window.addEventListener("resize", onResize, { passive: true });

    const trigger = ScrollTrigger.create({
      trigger: runway,
      start: "top top",
      end: "bottom bottom",
      scrub: 0,
      onUpdate: (self) => {
        targetProgressRef.current = clamp01(self.progress);
      },
    });

    const findNearestLoadedFrame = (targetIdx: number): HTMLImageElement | null => {
      const frames = framesRef.current;
      if (frames[targetIdx]) return frames[targetIdx];
      for (let delta = 1; delta < FRAME_COUNT; delta++) {
        if (targetIdx - delta >= 0 && frames[targetIdx - delta]) {
          return frames[targetIdx - delta];
        }
        if (targetIdx + delta < FRAME_COUNT && frames[targetIdx + delta]) {
          return frames[targetIdx + delta];
        }
      }
      return null;
    };

    const drawCanvasFrame = (p: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const frameIdx = Math.min(
        FRAME_COUNT - 1,
        Math.max(0, Math.round(p * (FRAME_COUNT - 1)))
      );
      const img = findNearestLoadedFrame(frameIdx);
      if (!img || !img.naturalWidth || !img.naturalHeight) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(
        canvas.width / img.naturalWidth,
        canvas.height / img.naturalHeight
      );
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const offsetX = (canvas.width - drawW) / 2;
      const offsetY = (canvas.height - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    };

    const setBeatStyle = (
      el: HTMLDivElement | null,
      opacity: number,
      liftPx: number,
      allowPointer = false
    ) => {
      if (!el) return;
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${liftPx.toFixed(1)}px, 0)`;
      if (allowPointer) {
        el.style.pointerEvents = opacity > 0.35 ? "auto" : "none";
      }
    };

    let rafId = 0;
    let lastTime = performance.now();
    let lastRenderedP = -1;

    const render = (p: number) => {
      // Bottom amber progress line
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      const explode = explodeFactor(p);
      const tilt = tiltAngleDeg(p);
      const spread = isCompact ? 50 : 84;

      // Canvas sequence update when frames are available
      if (useCanvasMode && framesReady) {
        drawCanvasFrame(p);
      }

      // 4-layer GSAP cutaway update (no rotateZ wobble on mobile to prevent shimmering)
      if (stackRef.current) {
        const rotateX = isCompact ? 8 + tilt * 0.45 : 10 + tilt * 0.65;
        const rotateZ = isCompact ? 0 : Math.sin(p * Math.PI) * -5;
        stackRef.current.style.transform = isCompact
          ? `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg)`
          : `perspective(1200px) rotateX(${rotateX.toFixed(
              2
            )}deg) rotateZ(${rotateZ.toFixed(2)}deg)`;
      }
      if (layerShellRef.current) {
        const y = -explode * spread * 1.48;
        const scale = 1 + explode * 0.03;
        layerShellRef.current.style.transform = `translate3d(0, ${y.toFixed(
          1
        )}px, 0) scale(${scale.toFixed(3)})`;
      }
      if (layerChipRef.current) {
        const y = -explode * spread * 0.44;
        layerChipRef.current.style.transform = `translate3d(0, ${y.toFixed(
          1
        )}px, 0)`;
      }
      if (layerCoilRef.current) {
        const y = explode * spread * 0.48;
        layerCoilRef.current.style.transform = `translate3d(0, ${y.toFixed(
          1
        )}px, 0)`;
      }
      if (layerBaseRef.current) {
        const y = explode * spread * 1.42;
        layerBaseRef.current.style.transform = `translate3d(0, ${y.toFixed(
          1
        )}px, 0)`;
      }

      // Warm amber interlayer glows
      const glowOp = (explode * 0.92).toFixed(3);
      if (interlayerGlow1Ref.current) {
        interlayerGlow1Ref.current.style.opacity = glowOp;
        interlayerGlow1Ref.current.style.transform = `translate3d(0, ${(
          -explode *
          spread *
          0.95
        ).toFixed(1)}px, 0) scale(${(0.85 + explode * 0.3).toFixed(3)})`;
      }
      if (interlayerGlow2Ref.current) {
        interlayerGlow2Ref.current.style.opacity = glowOp;
        interlayerGlow2Ref.current.style.transform = `translate3d(0, ${(
          explode *
          spread *
          0.02
        ).toFixed(1)}px, 0) scale(${(0.85 + explode * 0.34).toFixed(3)})`;
      }
      if (interlayerGlow3Ref.current) {
        interlayerGlow3Ref.current.style.opacity = glowOp;
        interlayerGlow3Ref.current.style.transform = `translate3d(0, ${(
          explode *
          spread *
          0.96
        ).toFixed(1)}px, 0) scale(${(0.85 + explode * 0.28).toFixed(3)})`;
      }
      if (stageHaloRef.current) {
        stageHaloRef.current.style.opacity = (0.5 + explode * 0.45).toFixed(3);
        stageHaloRef.current.style.transform = `scale(${(
          0.92 +
          explode * 0.22
        ).toFixed(3)})`;
      }

      // Story beat opacity + subtle rise
      const introOp = p < 0.01 ? 1 : bandOpacity(p, -0.01, 0.02, 0.11, 0.17);
      setBeatStyle(beatIntroRef.current, introOp, (1 - introOp) * -14);

      const shellOp = bandOpacity(p, 0.18, 0.24, 0.37, 0.43);
      setBeatStyle(beatShellRef.current, shellOp, (1 - shellOp) * 14);
      setBeatStyle(mobileLabelShellRef.current, shellOp, (1 - shellOp) * 10);

      const chipOp = bandOpacity(p, 0.43, 0.49, 0.62, 0.68);
      setBeatStyle(beatChipRef.current, chipOp, (1 - chipOp) * 14);
      setBeatStyle(mobileLabelChipRef.current, chipOp, (1 - chipOp) * 10);

      const coilOp = bandOpacity(p, 0.68, 0.74, 0.82, 0.87);
      setBeatStyle(beatCoilRef.current, coilOp, (1 - coilOp) * 14);
      setBeatStyle(mobileLabelCoilRef.current, coilOp, (1 - coilOp) * 10);

      const outroOp = bandOpacity(p, 0.87, 0.92, 1.01, 1.05);
      setBeatStyle(beatOutroRef.current, outroOp, (1 - outroOp) * 16, true);

      if (posterWrapRef.current && useCanvasMode && framesReady) {
        posterWrapRef.current.style.opacity = "0";
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const target = targetProgressRef.current;
      const current = currentProgressRef.current;
      // Frame-rate-independent smoothing: direct-tight on mobile touch, silky on desktop
      const alpha = isCompact ? 1 : 1 - Math.exp(-9.5 * dt);
      const next = current + (target - current) * alpha;
      const p = Math.abs(target - next) < 0.0004 ? target : next;
      currentProgressRef.current = p;

      if (Math.abs(p - lastRenderedP) >= 0.0004) {
        lastRenderedP = p;
        render(p);
      }

      if (isVisible) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    // Draw initial frame immediately
    render(currentProgressRef.current);
    lastRenderedP = currentProgressRef.current;

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const nextVisible = entries.some((e) => e.isIntersecting);
        isVisible = nextVisible;
        if (nextVisible && !rafId) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      },
      { rootMargin: "200px 0px" }
    );
    visibilityObserver.observe(runway);
    rafId = requestAnimationFrame(tick);

    return () => {
      isVisible = false;
      if (rafId) cancelAnimationFrame(rafId);
      visibilityObserver.disconnect();
      window.removeEventListener("resize", onResize);
      trigger.kill();
    };
  }, [reducedMotion, useCanvasMode, framesReady]);

  /* ========================================================================
   * REDUCED MOTION FALLBACK (assembled product + stacked copy, no pinning)
   * ====================================================================== */
  if (reducedMotion) {
    return (
      <section
        aria-label="Product engineering overview"
        className="w-full py-20 px-4 sm:px-6 lg:px-12 border-b border-border-subtle bg-showcase-static text-text"
      >
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <span className="liquid-glass-pill inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.2em] text-heading">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Inside IONYX
            </span>
            <h2
              className="font-serif font-semibold text-heading tracking-tight"
              style={{ fontSize: "clamp(2rem, 4.2vw, 3.5rem)" }}
            >
              Engineered, layer by layer.
            </h2>
          </div>

          <div className="liquid-glass-card p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-6 relative h-64 sm:h-72 rounded-[16px] overflow-hidden bg-surface border border-border-muted">
              <Image
                src={posterSrc}
                alt={productTitle}
                fill
                sizes="(max-width: 768px) 92vw, 460px"
                placeholder="blur"
                blurDataURL={WARM_BLUR_DATA_URL}
                className="object-cover warm-photo"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-bg-deep/85 via-transparent to-transparent"
              />
            </div>

            <div className="md:col-span-6 space-y-4">
              {[
                {
                  icon: ShieldCheck,
                  text: "Fire-retardant shell — built to stay cool",
                },
                {
                  icon: Cpu,
                  text: "Smart chip — charges fast, cuts off safe",
                },
                {
                  icon: Flame,
                  text: "Certified core — tested, not claimed",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.text}
                    className="liquid-glass-pill rounded-[14px] p-4 flex items-center gap-3.5"
                  >
                    <Icon className="h-5 w-5 text-accent shrink-0" />
                    <span className="text-sm text-text font-medium">
                      {item.text}
                    </span>
                  </div>
                );
              })}

              <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border-muted">
                {productPrice != null && (
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-2xl font-semibold text-heading">
                      {formatPrice(productPrice)}
                    </span>
                    {productMrp && productMrp > productPrice && (
                      <span className="text-xs text-heading/70 line-through">
                        {formatPrice(productMrp)}
                      </span>
                    )}
                  </div>
                )}
                <Link
                  href={productHref}
                  className="amber-shine-btn inline-flex items-center gap-2 bg-btn-primary hover:bg-btn-primary-hover text-btn-primary-fg font-bold text-sm min-h-[44px] px-6 py-2.5 rounded-[14px] transition"
                >
                  <span className="relative z-10">Shop Now</span>
                  <ArrowRight className="h-4 w-4 relative z-10" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ========================================================================
   * FULL SCROLL-SCRUBBED PINNED SHOWCASE (400vh desktop / 300vh mobile)
   * ====================================================================== */
  return (
    <section
      ref={runwayRef}
      aria-label="Exploded view product engineering showcase"
      className="relative w-full h-[300vh] md:h-[400vh] border-b border-border-subtle bg-showcase text-text"
    >
      {/* STICKY 100SVH STAGE */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col items-center justify-center px-4 sm:px-6 lg:px-12 pb-20 md:pb-0">
        {/* Ambient radial amber glow behind product (soft radial on mobile, extra blur on md+) */}
        <div
          ref={stageHaloRef}
          aria-hidden="true"
          className="pointer-events-none absolute w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem] rounded-full bg-showcase-halo md:blur-[120px] opacity-60 will-change-transform"
        />

        {/* Subtle corner watermark label (no backdrop-blur on mobile inside sticky stage) */}
        <div className="pointer-events-none absolute top-6 sm:top-8 left-1/2 -translate-x-1/2 z-20">
          <span className="bg-surface-elevated border border-border md:bg-surface-glass md:backdrop-blur-[16px] inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] text-heading/90">
            <Sparkles className="h-3 w-3 text-accent" />
            <span>Inside The Architecture</span>
          </span>
        </div>

        {/* ============================================================
         * BEAT 0 (0-15%): "Engineered, layer by layer."
         * ========================================================== */}
        <div
          ref={beatIntroRef}
          className="pointer-events-none absolute top-[15%] sm:top-[14%] inset-x-4 z-20 text-center will-change-transform"
        >
          <h2
            className="font-serif font-semibold text-heading tracking-tight leading-tight drop-shadow-stage"
            style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
          >
            Engineered, layer by layer.
          </h2>
          <p className="mt-2.5 text-xs sm:text-sm text-text/78 tracking-wide">
            Scroll to explore the precision stack inside
          </p>
        </div>

        {/* ============================================================
         * CENTER STAGE: MODE A (CANVAS) + MODE B (4-LAYER GSAP STACK)
         * ========================================================== */}
        <div className="relative w-full max-w-6xl mx-auto flex items-center justify-center min-h-[260px] sm:min-h-[380px]">
          {/* CANVAS (auto-active when /frames/charger/frame-0001.webp exists) */}
          <canvas
            ref={canvasRef}
            aria-label={productTitle}
            className={`absolute inset-0 w-full h-full max-w-[680px] max-h-[68vh] mx-auto z-10 transition-opacity duration-500 ${
              useCanvasMode && framesReady ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          />

          {/* POSTER + 4-LAYER EXPLODED HARDWARE STACK (fallback / pre-frame) */}
          <div
            ref={posterWrapRef}
            className={`relative w-full max-w-[300px] sm:max-w-[390px] h-[250px] sm:h-[310px] flex items-center justify-center z-10 transition-opacity duration-500 ${
              useCanvasMode && framesReady ? "opacity-0 pointer-events-none" : "opacity-100"
            }`}
          >
            <div
              ref={stackRef}
              className="relative w-full h-full flex items-center justify-center will-change-transform"
              style={{ transform: "perspective(1200px) rotateX(10deg)" }}
            >
              {/* INTERLAYER AMBER GLOWS (pre-feathered radial gradients; Gaussian blur desktop-only to avoid mobile GPU stall) */}
              <div
                ref={interlayerGlow1Ref}
                aria-hidden="true"
                className="pointer-events-none absolute w-[88%] h-14 rounded-full bg-showcase-glow-1 md:blur-xl opacity-0"
              />
              <div
                ref={interlayerGlow2Ref}
                aria-hidden="true"
                className="pointer-events-none absolute w-[92%] h-16 rounded-full bg-showcase-glow-2 md:blur-xl opacity-0"
              />
              <div
                ref={interlayerGlow3Ref}
                aria-hidden="true"
                className="pointer-events-none absolute w-[86%] h-14 rounded-full bg-showcase-glow-3 md:blur-xl opacity-0"
              />

              {/* LAYER 4 (BOTTOM): BASE CHASSIS & PORTS */}
              <div
                ref={layerBaseRef}
                aria-hidden="true"
                className="absolute w-[84%] sm:w-[88%] h-16 sm:h-20 rounded-[22px] bg-gradient-to-b from-bg-panel to-bg-pit border border-border-soft shadow-stage-base flex items-end justify-center pb-3 gap-4 will-change-transform"
              >
                <span className="w-9 h-2.5 rounded-full bg-bg-port border border-border-strong shadow-inner" />
                <span className="w-9 h-2.5 rounded-full bg-bg-port border border-border-strong shadow-inner" />
                <span className="w-4 h-2.5 rounded-full bg-accent/80 border border-heading/50" />
              </div>

              {/* LAYER 3 (LOWER-MID): CERTIFIED COPPER COIL & CORE */}
              <div
                ref={layerCoilRef}
                aria-hidden="true"
                className="absolute w-[78%] sm:w-[82%] h-20 sm:h-24 rounded-[20px] bg-gradient-to-br from-bg-warm/92 to-bg-lower/95 border border-border-amber-soft shadow-stage-coil flex items-center justify-center will-change-transform"
              >
                <svg
                  viewBox="0 0 220 90"
                  className="w-[84%] h-[82%]"
                  fill="none"
                >
                  <ellipse cx="110" cy="45" rx="88" ry="34" stroke="var(--color-accent)" strokeWidth="2.5" strokeOpacity="0.85" />
                  <ellipse cx="110" cy="45" rx="74" ry="28" stroke="var(--color-heading)" strokeWidth="1.5" strokeOpacity="0.7" />
                  <ellipse cx="110" cy="45" rx="60" ry="22" stroke="var(--color-accent)" strokeWidth="2.2" strokeOpacity="0.9" />
                  <ellipse cx="110" cy="45" rx="46" ry="16" stroke="var(--color-heading)" strokeWidth="1.4" strokeOpacity="0.75" />
                  <ellipse cx="110" cy="45" rx="30" ry="10" stroke="var(--color-accent)" strokeWidth="2" strokeOpacity="0.95" />
                  <circle cx="110" cy="45" r="7" fill="var(--color-heading)" fillOpacity="0.85" />
                </svg>
              </div>

              {/* LAYER 2 (UPPER-MID): SMART PCB & CONTROLLER CHIP */}
              <div
                ref={layerChipRef}
                aria-hidden="true"
                className="absolute w-[80%] sm:w-[84%] h-20 sm:h-24 rounded-[18px] bg-gradient-to-br from-bg-core/95 to-bg-dark/95 border border-border-chip shadow-stage-chip flex items-center justify-center will-change-transform"
              >
                <svg
                  viewBox="0 0 240 90"
                  className="w-[88%] h-[84%]"
                  fill="none"
                >
                  {/* Etched champagne/amber circuit traces */}
                  <path d="M12 22 H72 L86 36 H100" stroke="var(--color-heading)" strokeWidth="1.3" strokeOpacity="0.65" />
                  <path d="M12 45 H96" stroke="var(--color-accent)" strokeWidth="1.6" strokeOpacity="0.85" />
                  <path d="M12 68 H68 L84 54 H100" stroke="var(--color-heading)" strokeWidth="1.3" strokeOpacity="0.65" />
                  <path d="M228 22 H168 L154 36 H140" stroke="var(--color-heading)" strokeWidth="1.3" strokeOpacity="0.65" />
                  <path d="M228 45 H144" stroke="var(--color-accent)" strokeWidth="1.6" strokeOpacity="0.85" />
                  <path d="M228 68 H172 L156 54 H140" stroke="var(--color-heading)" strokeWidth="1.3" strokeOpacity="0.65" />
                  {/* Central Smart Controller IC */}
                  <rect x="96" y="23" width="48" height="44" rx="7" fill="var(--color-bg-pit)" stroke="var(--color-heading)" strokeWidth="1.5" />
                  <rect x="106" y="33" width="28" height="24" rx="4" fill="var(--color-accent)" fillOpacity="0.32" stroke="var(--color-accent)" strokeWidth="1.2" />
                  <circle cx="120" cy="45" r="4" fill="var(--color-heading)" />
                  {/* Micro pads */}
                  <circle cx="28" cy="22" r="3" fill="var(--color-accent)" />
                  <circle cx="212" cy="68" r="3" fill="var(--color-accent)" />
                  <circle cx="212" cy="22" r="2.5" fill="var(--color-heading)" />
                  <circle cx="28" cy="68" r="2.5" fill="var(--color-heading)" />
                </svg>
              </div>

              {/* LAYER 1 (TOP): FIRE-RETARDANT FROSTED OUTER SHELL (no backdrop-blur inside 3D-rotated stack on mobile) */}
              <div
                ref={layerShellRef}
                className="absolute w-[84%] sm:w-[88%] h-24 sm:h-28 rounded-[22px] overflow-hidden bg-surface/82 md:bg-surface-glass-subtle md:backdrop-blur-[18px] border border-border-highlight shadow-stage-shell flex items-center justify-center will-change-transform backface-hidden"
              >
                <Image
                  src={posterSrc}
                  alt={productTitle}
                  fill
                  sizes="(max-width: 768px) 84vw, 350px"
                  placeholder="blur"
                  blurDataURL={WARM_BLUR_DATA_URL}
                  className="object-cover warm-photo opacity-45"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-heading/20 via-bg/45 to-bg-deep/75"
                />
                <span className="relative z-10 font-serif text-xl sm:text-2xl font-semibold tracking-[0.22em] text-heading drop-shadow-stage-title">
                  IONYX
                </span>
              </div>
            </div>
          </div>

          {/* ============================================================
           * DESKTOP ALTERNATING CALLOUTS + 1PX CHAMPAGNE LEADER LINES
           * ========================================================== */}
          {/* Beat 1 (20-40%): Left -> Shell */}
          <div
            ref={beatShellRef}
            className="hidden md:flex items-center absolute left-2 lg:left-6 top-[22%] z-20 opacity-0 pointer-events-none will-change-transform"
          >
            <div className="liquid-glass-card px-5 py-4 max-w-[260px] rounded-[18px]">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-heading/78 mb-1">
                01 • Outer Shell
              </span>
              <p className="font-serif text-base text-heading leading-snug">
                Fire-retardant shell — built to stay cool
              </p>
            </div>
            <div className="flex items-center">
              <span className="block w-16 lg:w-28 h-px bg-heading/75" />
              <span className="block w-2.5 h-2.5 rounded-full bg-accent ring-4 ring-accent/25" />
            </div>
          </div>

          {/* Beat 2 (45-65%): Right -> Smart Chip */}
          <div
            ref={beatChipRef}
            className="hidden md:flex items-center absolute right-2 lg:right-6 top-[44%] z-20 opacity-0 pointer-events-none will-change-transform"
          >
            <div className="flex items-center">
              <span className="block w-2.5 h-2.5 rounded-full bg-accent ring-4 ring-accent/25" />
              <span className="block w-16 lg:w-28 h-px bg-heading/75" />
            </div>
            <div className="liquid-glass-card px-5 py-4 max-w-[260px] rounded-[18px]">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-heading/78 mb-1">
                02 • Smart IC
              </span>
              <p className="font-serif text-base text-heading leading-snug">
                Smart chip — charges fast, cuts off safe
              </p>
            </div>
          </div>

          {/* Beat 3 (70-85%): Left -> Coil / Core */}
          <div
            ref={beatCoilRef}
            className="hidden md:flex items-center absolute left-2 lg:left-6 bottom-[18%] z-20 opacity-0 pointer-events-none will-change-transform"
          >
            <div className="liquid-glass-card px-5 py-4 max-w-[260px] rounded-[18px]">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-heading/78 mb-1">
                03 • Certified Core
              </span>
              <p className="font-serif text-base text-heading leading-snug">
                Certified core — tested, not claimed
              </p>
            </div>
            <div className="flex items-center">
              <span className="block w-16 lg:w-28 h-px bg-heading/75" />
              <span className="block w-2.5 h-2.5 rounded-full bg-accent ring-4 ring-accent/25" />
            </div>
          </div>
        </div>

        {/* ============================================================
         * MOBILE LABELS (BELOW PRODUCT, NO LEADER LINES, NO BACKDROP-BLUR STACKING)
         * ========================================================== */}
        <div className="md:hidden relative w-full max-w-sm h-24 mt-6 z-20">
          <div
            ref={mobileLabelShellRef}
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 will-change-transform"
          >
            <div className="bg-surface-elevated border border-border shadow-pill px-5 py-3.5 w-full text-center rounded-[18px]">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-heading/78 mb-0.5">
                01 • Outer Shell
              </span>
              <p className="font-serif text-sm text-heading">
                Fire-retardant shell — built to stay cool
              </p>
            </div>
          </div>

          <div
            ref={mobileLabelChipRef}
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 will-change-transform"
          >
            <div className="bg-surface-elevated border border-border shadow-pill px-5 py-3.5 w-full text-center rounded-[18px]">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-heading/78 mb-0.5">
                02 • Smart IC
              </span>
              <p className="font-serif text-sm text-heading">
                Smart chip — charges fast, cuts off safe
              </p>
            </div>
          </div>

          <div
            ref={mobileLabelCoilRef}
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 will-change-transform"
          >
            <div className="bg-surface-elevated border border-border shadow-pill px-5 py-3.5 w-full text-center rounded-[18px]">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-heading/78 mb-0.5">
                03 • Certified Core
              </span>
              <p className="font-serif text-sm text-heading">
                Certified core — tested, not claimed
              </p>
            </div>
          </div>
        </div>

        {/* ============================================================
         * BEAT 4 (90-100%): REASSEMBLED PRICE + SHOP NOW CTA
         * ========================================================== */}
        <div
          ref={beatOutroRef}
          className="absolute bottom-24 md:bottom-14 inset-x-4 z-30 flex justify-center opacity-0 pointer-events-none will-change-transform"
        >
          <div className="bg-surface-elevated border border-border shadow-pill md:bg-surface-glass md:backdrop-blur-[20px] px-6 py-4 sm:px-8 sm:py-5 rounded-[20px] flex flex-wrap items-center justify-center gap-4 sm:gap-6 max-w-xl">
            <div className="text-center sm:text-left">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-heading/76">
                Ready to Experience
              </p>
              <div className="flex items-baseline justify-center sm:justify-start gap-2.5">
                {productPrice != null && (
                  <span className="text-xl sm:text-2xl font-semibold text-heading">
                    {formatPrice(productPrice)}
                  </span>
                )}
                {productPrice != null && productMrp && productMrp > productPrice && (
                  <span className="text-xs text-heading/70 line-through">
                    {formatPrice(productMrp)}
                  </span>
                )}
              </div>
            </div>

            <Link
              href={productHref}
              className="amber-shine-btn group inline-flex items-center justify-center gap-2 bg-btn-primary hover:bg-btn-primary-hover text-btn-primary-fg font-bold text-sm min-h-[44px] px-6 py-2.5 rounded-[14px] shadow-cta-sm transition-all duration-300 hover:-translate-y-0.5"
            >
              <span className="relative z-10">Shop Now</span>
              <ArrowRight className="h-4 w-4 relative z-10 group-hover:translate-x-1 transition-transform duration-300" />
            </Link>
          </div>
        </div>

        {/* THIN AMBER SCROLL PROGRESS LINE AT STAGE BOTTOM */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 inset-x-0 h-[2px] bg-surface-glass-mid z-30"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-accent origin-left will-change-transform"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>
    </section>
  );
}

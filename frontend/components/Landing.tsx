"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  motion,
  useScroll,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import {
  Sparkles,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ShoppingBag,
  Flame,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { getValidImageUrl } from "@/lib/getImageUrl";
import { useCurrency } from "@/app/context/CurrencyContext";
import GlassCard from "@/components/motion/GlassCard";
import MagneticButton from "@/components/motion/MagneticButton";
import { WARM_BLUR_DATA_URL } from "@/components/motion/blurPlaceholder";

type AdProduct = {
  _id: string;
  title: string;
  description: string;
  price: number;
  mrp?: number;
  brand: string;
  category: string;
  images?: string[];
  averageRating?: number;
  reviewCount?: number;
};

const EASE_LUXE = [0.22, 1, 0.36, 1] as const;

const COLLECTIONS = [
  {
    index: "01",
    href: "/products?category=Footwear",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80",
    alt: "Apparel & Footwear collection",
    chip: "Fashion & Footwear",
    title: "Streetwear & Kicks",
    subtitle: "Elevated silhouettes engineered for all-day movement.",
    cta: "Shop Apparel",
    span: "md:col-span-2 lg:col-span-2 lg:row-span-2 min-h-[280px] sm:min-h-[340px] lg:min-h-[456px]",
  },
  {
    index: "02",
    href: "/products?category=Powerbank",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
    alt: "Tech & Electronics collection",
    chip: "Tech & Innovation",
    title: "Next-Gen Devices",
    subtitle: "Pro audio, fast charging, and signature desk gear.",
    cta: "Shop Tech",
    span: "md:col-span-2 lg:col-span-2 min-h-[230px] sm:min-h-[220px]",
  },
  {
    index: "03",
    href: "/products?category=Cricket",
    image:
      "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=800&q=80",
    alt: "Sports & Equipment collection",
    chip: "Sports & Active",
    title: "Pro Athletic Gear",
    subtitle: "Built for match-day precision.",
    cta: "Shop Sports",
    span: "md:col-span-1 lg:col-span-1 min-h-[230px] sm:min-h-[220px]",
  },
  {
    index: "04",
    href: "/products?category=Fitness",
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    alt: "Fitness & Accessories collection",
    chip: "Lifestyle & Fitness",
    title: "Daily Essentials",
    subtitle: "Refined carry for every hour.",
    cta: "Shop Lifestyle",
    span: "md:col-span-1 lg:col-span-1 min-h-[230px] sm:min-h-[220px]",
  },
];

const TRUST_ITEMS = [
  {
    index: "01",
    icon: Truck,
    title: "24-Hour Express Dispatch",
    copy: "Shipped within 24h with live SMS tracking",
  },
  {
    index: "02",
    icon: ShieldCheck,
    title: "1-Year Official Warranty",
    copy: "100% authentic tech with brand coverage",
  },
  {
    index: "03",
    icon: RotateCcw,
    title: "7-Day Easy Exchange",
    copy: "Hassle-free return policy & instant refunds",
  },
  {
    index: "04",
    icon: BadgeCheck,
    title: "256-Bit Encrypted Payments",
    copy: "PCI-DSS compliant via Razorpay, UPI & COD",
  },
];

const HEADLINE_LINE_1 = ["Certified", "Fast", "Power"];
const HEADLINE_LINE_2 = ["&", "Pro", "Audio", "Gear."];

export default function UniversalLanding({
  initialAds = [],
  initialHasAdminSelected = false,
}: {
  initialAds?: AdProduct[];
  initialHasAdminSelected?: boolean;
}) {
  const { formatPrice } = useCurrency();
  const [ads, setAds] = useState<AdProduct[]>(initialAds);
  const [activeAdIndex, setActiveAdIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [hasAdminSelectedAds, setHasAdminSelectedAds] = useState(
    initialHasAdminSelected
  );

  const heroRef = useRef<HTMLElement>(null);
  const collectionsRef = useRef<HTMLElement>(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const orbParallaxY = useTransform(heroScroll, [0, 1], [0, -90]);
  const orbParallaxSlowY = useTransform(heroScroll, [0, 1], [0, 65]);
  const featuredImageY = useTransform(heroScroll, [0, 1], [0, -28]);
  const heroCopyY = useTransform(heroScroll, [0, 1], [0, 32]);
  const heroCopyOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.25]);

  const { scrollYProgress: collectionsScroll } = useScroll({
    target: collectionsRef,
    offset: ["start end", "end start"],
  });
  const collectionImageScale = useTransform(
    collectionsScroll,
    [0, 0.5, 1],
    [1.08, 1.02, 1.08]
  );

  useEffect(() => {
    setAds(initialAds);
    setHasAdminSelectedAds(initialHasAdminSelected);
  }, [initialAds, initialHasAdminSelected]);

  useEffect(() => {
    if (ads.length <= 1 || isPaused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = setInterval(() => {
      setActiveAdIndex((prev) => (prev + 1) % ads.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [ads.length, isPaused]);

  const currentAd = ads.length > 0 ? ads[activeAdIndex % ads.length] : null;
  const discount =
    currentAd && currentAd.mrp && currentAd.mrp > currentAd.price
      ? Math.round(((currentAd.mrp - currentAd.price) / currentAd.mrp) * 100)
      : 0;

  return (
    <>
      {/* ================= HERO SHOWCASE (ASYMMETRIC ATELIER) ================= */}
      <section
        ref={heroRef}
        className="relative w-full min-h-0 lg:min-h-[90vh] text-[#F7EFE3] overflow-x-clip flex items-center pt-8 pb-16 sm:pt-12 sm:pb-24 lg:py-24 px-4 sm:px-6 lg:px-12 border-b border-[rgba(244,217,160,0.16)]"
      >
        {/* Subtle Tactile Luxury Film Grain */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 luxury-grain opacity-[0.045]"
        />

        {/* Subtle Architectural Grid Lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,rgba(244,217,160,0.4)_1px,transparent_1px),linear-gradient(to_bottom,rgba(244,217,160,0.4)_1px,transparent_1px)] bg-[size:88px_88px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,#000_25%,transparent_80%)]"
        />

        {/* Drifting Ambient Orbs with Scroll Parallax */}
        <motion.div
          aria-hidden="true"
          style={{ y: orbParallaxY }}
          className="pointer-events-none absolute -top-20 left-1/4 w-[20rem] h-[20rem] sm:w-[38rem] sm:h-[38rem] rounded-full bg-[#C8792C]/22 blur-[90px] sm:blur-[140px] orb-drift-a"
        />
        <motion.div
          aria-hidden="true"
          style={{ y: orbParallaxSlowY }}
          className="pointer-events-none absolute top-24 -right-24 w-[18rem] h-[18rem] sm:w-[34rem] sm:h-[34rem] rounded-full bg-[#F4D9A0]/16 blur-[90px] sm:blur-[140px] orb-drift-b"
        />
        <motion.div
          aria-hidden="true"
          style={{ y: orbParallaxY }}
          className="pointer-events-none absolute -bottom-24 left-8 w-[16rem] h-[16rem] sm:w-[28rem] sm:h-[28rem] rounded-full bg-[#C8792C]/16 blur-[80px] sm:blur-[130px] orb-drift-b"
        />

        <div className="max-w-7xl mx-auto relative z-10 w-full min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* HERO LEFT CONTENT */}
            <motion.div
              style={{ y: heroCopyY, opacity: heroCopyOpacity }}
              className="lg:col-span-7 space-y-5 sm:space-y-7 min-w-0"
            >
              {/* Eyebrow Chip */}
              <motion.div
                initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.65, ease: EASE_LUXE }}
                className="liquid-glass-pill inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-2xl sm:rounded-full text-[#F4D9A0]/90 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.1em] sm:tracking-[0.2em] leading-snug max-w-full"
              >
                <Sparkles
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[#C8792C] shrink-0"
                />
                <span>Certified Fast Power • Pro Audio • Curated Gear</span>
              </motion.div>

              {/* Main Word-by-Word Serif Headline */}
              <h1
                className="font-serif font-semibold tracking-tight leading-[1.06] text-[#F4D9A0]"
                style={{ fontSize: "clamp(2.1rem, 6vw, 4.9rem)" }}
              >
                <span className="flex flex-wrap gap-x-[0.24em]">
                  {HEADLINE_LINE_1.map((word, idx) => (
                    <motion.span
                      key={word}
                      initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{
                        duration: 0.72,
                        delay: 0.1 + idx * 0.08,
                        ease: EASE_LUXE,
                      }}
                      className="inline-block"
                    >
                      {word}
                    </motion.span>
                  ))}
                </span>
                <span className="flex flex-wrap gap-x-[0.24em] text-[#F7EFE3]">
                  {HEADLINE_LINE_2.map((word, idx) => (
                    <motion.span
                      key={word}
                      initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{
                        duration: 0.72,
                        delay: 0.34 + idx * 0.08,
                        ease: EASE_LUXE,
                      }}
                      className="inline-block italic font-medium"
                    >
                      {word}
                    </motion.span>
                  ))}
                </span>
              </h1>

              {/* Subtext */}
              <motion.p
                initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, delay: 0.56, ease: EASE_LUXE }}
                className="text-[#F7EFE3]/92 text-base sm:text-lg max-w-xl leading-relaxed"
              >
                Elevate your daily setup with high-speed MagSafe power banks,
                240W fast-charging cables, ergonomic gear, and high-fidelity
                audio equipment.
              </motion.p>

              {/* CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, delay: 0.68, ease: EASE_LUXE }}
                className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
              >
                <MagneticButton>
                  <Link
                    href="/products"
                    className="amber-shine-btn group w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-[#C8792C] hover:bg-[#D68536] text-[#23170D] font-bold text-base min-h-[52px] px-8 py-4 rounded-[20px] shadow-[0_14px_34px_rgba(200,121,44,0.34)] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                  >
                    <ShoppingBag
                      aria-hidden="true"
                      className="h-5 w-5 relative z-10"
                    />
                    <span className="relative z-10">Explore Catalog</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-5 w-5 relative z-10 group-hover:translate-x-1 transition-transform duration-300"
                    />
                  </Link>
                </MagneticButton>

                <Link
                  href="/products?sort=newest"
                  className="liquid-glass-pill group inline-flex items-center justify-center gap-2.5 hover:border-[#C8792C]/65 hover:bg-[rgba(244,217,160,0.12)] text-[#F7EFE3] font-semibold text-base min-h-[52px] px-7 py-4 rounded-[20px] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                >
                  <Flame aria-hidden="true" className="h-5 w-5 text-[#C8792C]" />
                  <span>New Arrivals</span>
                </Link>
              </motion.div>

              {/* Trust Strip */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.8, ease: EASE_LUXE }}
                className="pt-5 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-[#F4D9A0]/84 border-t border-[rgba(244,217,160,0.18)]"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Truck aria-hidden="true" className="h-4 w-4 text-[#C8792C]" />
                  Express 24h Shipping
                </span>
                <span className="flex items-center gap-2 font-medium">
                  <ShieldCheck
                    aria-hidden="true"
                    className="h-4 w-4 text-[#C8792C]"
                  />
                  1-Year Official Warranty
                </span>
                <span className="flex items-center gap-2 font-medium">
                  <RotateCcw
                    aria-hidden="true"
                    className="h-4 w-4 text-[#C8792C]"
                  />
                  7-Day Easy Exchange
                </span>
              </motion.div>
            </motion.div>

            {/* HERO RIGHT SHOWCASE: FEATURED LIQUID GLASS CARD + ROTATING SEAL */}
            {currentAd && (
              <div className="lg:col-span-5 flex justify-center min-w-0">
                <motion.div
                  initial={{
                    opacity: 0,
                    y: 36,
                    scale: 0.94,
                    filter: "blur(10px)",
                  }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                  transition={{
                    type: "spring",
                    stiffness: 115,
                    damping: 19,
                    mass: 0.95,
                    delay: 0.25,
                  }}
                  className="w-full max-w-md relative group min-w-0"
                >
                  {/* Soft Amber + Champagne Glow directly behind the glass card */}
                  <div
                    aria-hidden="true"
                    className="absolute -inset-3 sm:-inset-6 rounded-[28px] sm:rounded-[36px] bg-[radial-gradient(circle_at_35%_25%,rgba(200,121,44,0.44),transparent_62%),radial-gradient(circle_at_75%_80%,rgba(244,217,160,0.3),transparent_58%)] blur-xl sm:blur-2xl opacity-80 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  />

                  {/* Rotating Circular Atelier Seal (desktop) */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:flex items-center justify-center absolute -top-9 -right-9 w-24 h-24 rounded-full z-20 pointer-events-none"
                  >
                    <div className="absolute inset-1 rounded-full bg-[#3B2C1E]/85 border border-[rgba(244,217,160,0.35)] backdrop-blur-md" />
                    <svg
                      viewBox="0 0 100 100"
                      className="w-full h-full animate-spin-slow relative z-10"
                    >
                      <defs>
                        <path
                          id="ionyx-seal-path"
                          d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                        />
                      </defs>
                      <text
                        fill="#F4D9A0"
                        fontSize="8.4"
                        fontWeight="600"
                        letterSpacing="2.4"
                      >
                        <textPath href="#ionyx-seal-path">
                          IONYX • CERTIFIED CRAFT • FLAGSHIP •
                        </textPath>
                      </text>
                    </svg>
                    <Sparkles className="absolute w-4 h-4 text-[#C8792C] z-20" />
                  </div>

                  <GlassCard className="p-4 sm:p-7 hover:-translate-y-1.5 min-h-0 sm:min-h-[468px] flex flex-col justify-between">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentAd._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.35, ease: EASE_LUXE }}
                        className="relative z-10 flex flex-col justify-between h-full"
                      >
                        {/* Top Badge & Rating */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 sm:mb-5 pr-0 sm:pr-6">
                          <span className="liquid-glass-pill px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] rounded-full text-[#F4D9A0] flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C8792C] opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C8792C]" />
                            </span>
                            {hasAdminSelectedAds
                              ? `Featured ${
                                  ads.length > 1
                                    ? `(${activeAdIndex + 1}/${ads.length})`
                                    : ""
                                }`
                              : "Top Selling Product"}
                          </span>

                          {currentAd.averageRating != null &&
                          currentAd.averageRating > 0 ? (
                            <span className="flex items-center gap-1 text-xs font-semibold text-[#F4D9A0] shrink-0">
                              <Star
                                aria-hidden="true"
                                className="h-3.5 w-3.5 fill-[#C8792C] text-[#C8792C]"
                              />
                              {currentAd.averageRating}
                              {currentAd.reviewCount
                                ? ` (${currentAd.reviewCount})`
                                : ""}
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-[11px] font-medium text-[#F4D9A0]/80 shrink-0">
                              <Star
                                aria-hidden="true"
                                className="h-3.5 w-3.5 fill-[#C8792C] text-[#C8792C]"
                              />
                              Verified
                            </span>
                          )}
                        </div>

                        {/* Warm Mocha Glass Image Frame */}
                        <div className="w-full h-52 sm:h-60 rounded-[16px] overflow-hidden mb-4 sm:mb-5 relative bg-[rgba(59,44,30,0.48)] border border-[rgba(244,217,160,0.16)]">
                          <motion.div
                            style={{ y: featuredImageY }}
                            className="relative w-full h-[112%] -top-[6%]"
                          >
                            <Image
                              src={getValidImageUrl(
                                currentAd.images?.[0],
                                currentAd.category
                              )}
                              alt={currentAd.title}
                              fill
                              priority
                              sizes="(max-width: 1024px) 92vw, 420px"
                              placeholder="blur"
                              blurDataURL={WARM_BLUR_DATA_URL}
                              className="object-cover warm-photo transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                            />
                          </motion.div>
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#3B2C1E]/85 via-[#5B4632]/25 to-transparent pointer-events-none"
                          />
                          {discount > 0 && (
                            <span className="absolute top-3 left-3 bg-[#C8792C] text-[#23170D] font-bold text-[10px] px-3 py-1 rounded-full uppercase tracking-[0.14em] shadow-md">
                              {discount}% OFF
                            </span>
                          )}
                        </div>

                        {/* Editorial Copy */}
                        <div className="space-y-2">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4D9A0]/82 block">
                            {currentAd.brand || "IONYX Select"} •{" "}
                            {currentAd.category}
                          </span>
                          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#F4D9A0] leading-snug line-clamp-2 min-h-[2.6em]">
                            {currentAd.title}
                          </h2>
                          {currentAd.description && (
                            <p className="text-xs sm:text-sm text-[#F7EFE3]/84 line-clamp-2 leading-relaxed">
                              {currentAd.description}
                            </p>
                          )}
                        </div>

                        {/* Bottom Price & CTA */}
                        <div className="mt-4 sm:mt-5 pt-4 border-t border-[rgba(244,217,160,0.2)] flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <span className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[#F4D9A0]/76 block">
                              Special Offer
                            </span>
                            <div className="flex items-baseline gap-2.5">
                              <span className="text-2xl font-semibold text-[#F4D9A0] tracking-tight">
                                {formatPrice(currentAd.price)}
                              </span>
                              {currentAd.mrp &&
                                currentAd.mrp > currentAd.price && (
                                  <span className="text-xs text-[#F4D9A0]/70 line-through">
                                    {formatPrice(currentAd.mrp)}
                                  </span>
                                )}
                            </div>
                          </div>

                          <Link
                            href={`/products/${currentAd._id}`}
                            className="amber-shine-btn group/cta inline-flex items-center justify-center gap-1.5 bg-[#C8792C] hover:bg-[#D68536] text-[#23170D] font-bold text-xs min-h-[44px] px-5 py-2.5 rounded-[14px] transition-all duration-300 shadow-[0_10px_24px_rgba(200,121,44,0.3)] hover:-translate-y-0.5 shrink-0 cursor-pointer"
                          >
                            <span className="relative z-10">Shop Now</span>
                            <ChevronRight
                              aria-hidden="true"
                              className="h-4 w-4 relative z-10 group-hover/cta:translate-x-0.5 transition-transform"
                            />
                          </Link>
                        </div>

                        {/* Carousel Dots + Accessible Pause Toggle */}
                        {ads.length > 1 && (
                          <div className="flex items-center justify-center gap-1.5 mt-4">
                            {ads.map((ad, i) => (
                              <button
                                key={ad._id}
                                type="button"
                                onClick={() => setActiveAdIndex(i)}
                                className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-full cursor-pointer"
                                aria-label={`Show featured product ${i + 1}`}
                                aria-current={i === activeAdIndex}
                              >
                                <span
                                  className={`h-1.5 rounded-full transition-all duration-300 ${
                                    i === activeAdIndex
                                      ? "w-6 bg-[#C8792C]"
                                      : "w-1.5 bg-[#F4D9A0]/35"
                                  }`}
                                />
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setIsPaused((p) => !p)}
                              aria-label={
                                isPaused
                                  ? "Resume featured carousel"
                                  : "Pause featured carousel"
                              }
                              aria-pressed={isPaused}
                              className="ml-1 min-w-[28px] min-h-[28px] rounded-full border border-[rgba(244,217,160,0.28)] flex items-center justify-center text-[#F4D9A0] hover:border-[#C8792C] transition cursor-pointer"
                            >
                              {isPaused ? (
                                <Play className="h-3 w-3" />
                              ) : (
                                <Pause className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </GlassCard>
                </motion.div>
              </div>
            )}
          </div>

          {/* Desktop Animated Scroll Cue */}
          <div
            aria-hidden="true"
            className="hidden lg:flex flex-col items-center gap-2 mt-12 opacity-80"
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#F4D9A0]/78">
              Scroll to explore
            </span>
            <div className="w-px h-9 bg-[rgba(244,217,160,0.2)] overflow-hidden relative">
              <span className="block w-full h-full bg-gradient-to-b from-transparent via-[#C8792C] to-[#F4D9A0] animate-scroll-cue" />
            </div>
          </div>
        </div>
      </section>

      {/* ================= ASYMMETRIC BENTO COLLECTIONS ================= */}
      <section
        ref={collectionsRef}
        className="py-20 lg:py-28 px-4 sm:px-6 lg:px-12 border-b border-[rgba(244,217,160,0.16)] text-[#F7EFE3] relative overflow-x-clip"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[56rem] h-[28rem] rounded-full bg-[radial-gradient(circle,rgba(200,121,44,0.2),rgba(244,217,160,0.08)_50%,transparent_72%)] blur-[120px] orb-drift-a"
        />

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.65, ease: EASE_LUXE }}
            className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6"
          >
            <div className="space-y-3 max-w-xl">
              <div className="liquid-glass-pill inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4D9A0]">
                <Sparkles
                  aria-hidden="true"
                  className="h-3.5 w-3.5 text-[#C8792C]"
                />
                <span>Curated Departments</span>
              </div>
              <h2
                className="font-serif font-semibold text-[#F4D9A0] tracking-tight"
                style={{ fontSize: "clamp(2rem, 3.8vw, 3.2rem)" }}
              >
                Explore Our Store Collections
              </h2>
            </div>

            <p className="text-sm sm:text-base text-[#F7EFE3]/86 max-w-md leading-relaxed">
              From athletic footwear and sportswear to next-generation gadgets
              and daily accessories.
            </p>
          </motion.div>

          {/* Asymmetric Apple-Style Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {COLLECTIONS.map((col, idx) => (
              <motion.div
                key={col.href}
                initial={{ opacity: 0, y: 26, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, amount: "some" }}
                transition={{
                  duration: 0.65,
                  delay: idx * 0.08,
                  ease: EASE_LUXE,
                }}
                className={col.span}
              >
                <Link
                  href={col.href}
                  className="group block h-full cursor-pointer"
                >
                  <GlassCard className="p-5 sm:p-7 flex flex-col justify-between h-full hover:-translate-y-1.5">
                    {/* Warm-graded Photo with Scroll Scale */}
                    <motion.div
                      style={{ scale: collectionImageScale }}
                      className="absolute inset-0 z-0"
                    >
                      <Image
                        src={col.image}
                        alt={col.alt}
                        fill
                        loading="lazy"
                        sizes={
                          idx === 0
                            ? "(max-width: 1024px) 100vw, 50vw"
                            : idx === 1
                            ? "(max-width: 1024px) 100vw, 50vw"
                            : "(max-width: 1024px) 50vw, 25vw"
                        }
                        placeholder="blur"
                        blurDataURL={WARM_BLUR_DATA_URL}
                        className="object-cover warm-photo transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                      />
                    </motion.div>

                    {/* Mocha Bottom-to-Transparent Overlay */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#3B2C1E]/95 via-[#5B4632]/52 to-[#3B2C1E]/22 z-[1]"
                    />

                    {/* Top Row: Label Chip + Editorial Index */}
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span className="liquid-glass-pill inline-flex px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] rounded-full text-[#F4D9A0]">
                        {col.chip}
                      </span>
                      <span className="font-serif text-lg sm:text-xl font-medium text-[#F4D9A0]/70 group-hover:text-[#F4D9A0] transition-colors">
                        {col.index}
                      </span>
                    </div>

                    {/* Bottom Heading + Corner Arrow Pill */}
                    <div className="relative z-10 flex items-end justify-between gap-4">
                      <div className="space-y-1.5">
                        <h3
                          className={`font-serif font-semibold text-[#F4D9A0] group-hover:text-[#F7EFE3] transition-colors leading-tight ${
                            idx === 0 ? "text-3xl sm:text-4xl" : "text-2xl"
                          }`}
                        >
                          {col.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#F7EFE3]/86 max-w-xs leading-relaxed">
                          {col.subtitle}
                        </p>
                      </div>

                      <span
                        aria-hidden="true"
                        className="shrink-0 w-10 h-10 rounded-full border border-[rgba(244,217,160,0.35)] bg-[rgba(59,44,30,0.55)] backdrop-blur-md text-[#F4D9A0] flex items-center justify-center transition-all duration-300 group-hover:bg-[#C8792C] group-hover:text-[#23170D] group-hover:border-[#C8792C] group-hover:rotate-45"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= ARCHITECTURAL TRUST CARDS ================= */}
      <section className="py-20 lg:py-24 px-4 sm:px-6 lg:px-12 border-b border-[rgba(244,217,160,0.16)] text-[#F7EFE3] relative overflow-x-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/4 -translate-y-1/2 w-[30rem] h-[20rem] rounded-full bg-[#C8792C]/22 blur-[120px] orb-drift-b"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-1/4 -translate-y-1/2 w-[26rem] h-[18rem] rounded-full bg-[#F4D9A0]/14 blur-[120px] orb-drift-a"
        />

        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7 relative z-10">
          {TRUST_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, amount: "some" }}
                transition={{
                  duration: 0.65,
                  delay: idx * 0.08,
                  ease: EASE_LUXE,
                }}
              >
                <GlassCard className="p-6 sm:p-7 h-full hover:-translate-y-1.5 space-y-4 group">
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="w-12 h-12 rounded-[14px] bg-[rgba(200,121,44,0.22)] border border-[rgba(244,217,160,0.28)] text-[#C8792C] flex items-center justify-center group-hover:bg-[#C8792C] group-hover:text-[#23170D] transition-colors duration-300">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </div>
                    <span className="font-serif text-3xl font-medium text-[#F4D9A0]/28 group-hover:text-[#F4D9A0]/55 transition-colors select-none">
                      {item.index}
                    </span>
                  </div>
                  <h3 className="relative z-10 font-serif font-semibold text-lg text-[#F4D9A0]">
                    {item.title}
                  </h3>
                  <p className="relative z-10 text-xs sm:text-sm text-[#F7EFE3]/85 leading-relaxed">
                    {item.copy}
                  </p>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      </section>
    </>
  );
}

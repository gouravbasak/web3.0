"use client";

import { useState, useEffect } from "react";

import Link from "next/link";
import {
  Sparkles,
  Zap,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  ArrowRight,
  BadgeCheck,
  ShoppingBag,
  Layers,
  Flame,
  Award,
  ChevronRight
} from "lucide-react";
import { getApiBaseUrl } from "@/lib/apiBase";
import { getValidImageUrl } from "@/lib/getImageUrl";
import { useCurrency } from "@/app/context/CurrencyContext";

const API = getApiBaseUrl();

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

export default function UniversalLanding({ initialAds = [], initialHasAdminSelected = false }: { initialAds?: AdProduct[], initialHasAdminSelected?: boolean }) {
  const { formatPrice } = useCurrency();
  const [ads, setAds] = useState<AdProduct[]>(initialAds);
  const [activeAdIndex, setActiveAdIndex] = useState(0);
  const [hasAdminSelectedAds, setHasAdminSelectedAds] = useState(initialHasAdminSelected);

  // If props change (e.g. client side navigation), update state
  useEffect(() => {
    setAds(initialAds);
    setHasAdminSelectedAds(initialHasAdminSelected);
  }, [initialAds, initialHasAdminSelected]);



  // 🔁 1-BY-1 AUTO SLIDESHOW FOR ADS
  useEffect(() => {
    if (ads.length <= 1) return;

    const timer = setInterval(() => {
      setActiveAdIndex((prev) => (prev + 1) % ads.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [ads.length]);

  return (
    <>
      {/* ================= LIQUID GLASS LUXURY HERO SHOWCASE ================= */}
      <section className="relative w-full min-h-[88vh] text-[#F7F1E5] overflow-hidden flex items-center pt-12 pb-20 px-4 sm:px-6 lg:px-12 border-b border-[rgba(244,217,160,0.16)]">
        
        {/* SOFT AMBER RADIAL GLOWS (NO BRIGHT / PURPLE / BLUE GRADIENTS) */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] bg-[#C8792C]/18 rounded-full blur-[150px] pointer-events-none" />
        <div className="absolute -top-24 right-10 w-96 h-96 bg-[#F4D9A0]/10 rounded-full blur-[130px] pointer-events-none" />
        <div className="absolute bottom-10 left-10 w-96 h-96 bg-[#C8792C]/12 rounded-full blur-[130px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
            
            {/* HERO LEFT CONTENT */}
            <div className="lg:col-span-7 space-y-7">
              
              {/* Category Pill Badge */}
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[rgba(244,217,160,0.08)] border border-[rgba(244,217,160,0.25)] text-[#F4D9A0] text-xs font-semibold uppercase tracking-[0.2em] backdrop-blur-[20px]">
                <Sparkles className="h-3.5 w-3.5 text-[#C8792C]" />
                <span>Certified Fast Power • Pro Audio • Curated Gear</span>
              </div>

              {/* Main Headline */}
              <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight text-[#F4D9A0] leading-[1.08]">
                Certified Fast Power <br />
                <span className="text-[#F7F1E5]">
                  &amp; Pro Audio Gear.
                </span>
              </h1>

              {/* Description */}
              <p className="text-[#E8DCC8] text-base sm:text-lg max-w-xl leading-relaxed">
                Elevate your daily ritual with high-speed MagSafe power banks, 240W fast-charging cables, ergonomic gear, and high-fidelity audio equipment.
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <Link
                  href="/products"
                  className="group relative inline-flex items-center justify-center gap-3 bg-[#C8792C] hover:bg-[#D68638] text-[#1E140A] font-bold text-base px-8 py-4 rounded-[20px] shadow-[0_14px_32px_rgba(200,121,44,0.32)] transition-all duration-300 hover:-translate-y-0.5"
                >
                  <ShoppingBag className="h-5 w-5" />
                  Explore Catalog
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  href="/products?sort=newest"
                  className="inline-flex items-center justify-center gap-2 bg-[rgba(244,217,160,0.08)] hover:bg-[rgba(244,217,160,0.14)] backdrop-blur-[20px] border border-[rgba(244,217,160,0.25)] text-[#F7F1E5] font-semibold text-base px-7 py-4 rounded-[20px] transition-all duration-300"
                >
                  <Flame className="h-5 w-5 text-[#C8792C]" /> New Arrivals
                </Link>
              </div>

              {/* Value proposition badges */}
              <div className="pt-5 flex flex-wrap items-center gap-6 text-xs text-[#E8DCC8] border-t border-[rgba(244,217,160,0.18)]">
                <span className="flex items-center gap-2 font-medium">
                  <Truck className="h-4 w-4 text-[#F4D9A0]" /> Express 24h Shipping
                </span>
                <span className="flex items-center gap-2 font-medium">
                  <ShieldCheck className="h-4 w-4 text-[#F4D9A0]" /> 1-Year Official Warranty
                </span>
                <span className="flex items-center gap-2 font-medium">
                  <RotateCcw className="h-4 w-4 text-[#C8792C]" /> 7-Day Easy Exchange
                </span>
              </div>


            </div>

            {/* HERO RIGHT SHOWCASE: DYNAMIC 1-BY-1 ADMIN AD CAROUSEL */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-md relative group">
                
                {/* Soft Amber Glow Behind Card */}
                <div className="absolute -inset-2 bg-[#C8792C]/25 rounded-[24px] blur-2xl opacity-45 group-hover:opacity-65 transition duration-500 pointer-events-none" />

                {/* Main Frosted Glass Card Container */}
                <div className="relative liquid-glass-card p-6 sm:p-7 overflow-hidden transition-all duration-300 min-h-[450px]">
                  
                  {ads.length > 0 ? (
                    (() => {
                      const currentAd = ads[activeAdIndex];
                      const discount = currentAd.mrp && currentAd.mrp > currentAd.price
                        ? Math.round(((currentAd.mrp - currentAd.price) / currentAd.mrp) * 100)
                        : 0;

                      return (
                        <div key={currentAd._id} className="animate-in fade-in duration-500 flex flex-col justify-between h-full">
                          {/* Top Badge & Slide Indicator */}
                          <div className="flex items-center justify-between mb-4">
                            <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] rounded-full bg-[rgba(244,217,160,0.12)] text-[#F4D9A0] border border-[rgba(244,217,160,0.28)] flex items-center gap-1.5">
                              <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C8792C] opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C8792C]" />
                              </span>
                              {hasAdminSelectedAds 
                                ? `★ Featured Ad ${ads.length > 1 ? `(${activeAdIndex + 1}/${ads.length})` : ""}`
                                : "★ Top Selling Product"}
                            </span>

                            <span className="flex items-center gap-1 text-xs font-semibold text-[#F4D9A0]">
                              <Star className="h-3.5 w-3.5 fill-[#C8792C] text-[#C8792C]" /> {currentAd.averageRating || "4.9"} ({currentAd.reviewCount || 12}+ Reviews)
                            </span>
                          </div>

                          {/* Image Container with Fixed Bounds */}
                          <div className="w-full h-60 rounded-[14px] overflow-hidden mb-4 relative bg-[#3D2E20]/70 border border-[rgba(244,217,160,0.14)] flex items-center justify-center p-4">
                            <img
                              src={getValidImageUrl(currentAd.images?.[0], currentAd.category)}
                              alt={currentAd.title}
                              className="w-full h-full object-contain p-2 transform group-hover:scale-105 transition-transform duration-700 ease-out"
                            />
                            {discount > 0 && (
                              <span className="absolute top-3 left-3 bg-[#C8792C] text-[#1E140A] font-bold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider shadow-md">
                                {discount}% OFF
                              </span>
                            )}
                          </div>

                          {/* Editorial Copy */}
                          <div className="space-y-1.5">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F4D9A0]/85 block">
                              {currentAd.brand || "IONYX Select"} • {currentAd.category}
                            </span>
                            <h3 className="font-serif text-2xl font-semibold text-[#F4D9A0] leading-tight truncate">
                              {currentAd.title}
                            </h3>
                            <p className="text-xs text-[#E8DCC8] line-clamp-2 leading-relaxed h-8">
                              {currentAd.description}
                            </p>
                          </div>

                          {/* Bottom Price & Call To Action */}
                          <div className="mt-4 pt-3 border-t border-[rgba(244,217,160,0.18)] flex items-center justify-between">
                            <div>
                              <span className="text-[10px] uppercase tracking-wider font-semibold text-[#D6C6AE] block">Special Offer</span>
                              <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-semibold text-[#F7F1E5] tracking-tight">{formatPrice(currentAd.price)}</span>
                                {currentAd.mrp && currentAd.mrp > currentAd.price && (
                                  <span className="text-xs text-[#D6C6AE]/75 line-through">{formatPrice(currentAd.mrp)}</span>
                                )}
                              </div>
                            </div>

                            <Link
                              href={`/products/${currentAd._id}`}
                              className="inline-flex items-center gap-1 bg-[#C8792C] hover:bg-[#D68638] text-[#1E140A] font-bold text-xs px-4 py-2.5 rounded-[14px] transition shadow-md hover:scale-105"
                            >
                              Shop Now <ChevronRight className="h-4 w-4" />
                            </Link>
                          </div>

                          {/* CAROUSEL PROGRESS DOTS */}
                          {ads.length > 1 && (
                            <div className="flex items-center justify-center gap-2 mt-3 pt-1">
                              {ads.map((_, i) => (
                                <button
                                  key={i}
                                  onClick={() => setActiveAdIndex(i)}
                                  className={`h-1.5 rounded-full transition-all duration-300 ${
                                    i === activeAdIndex ? "w-6 bg-[#C8792C]" : "w-1.5 bg-[rgba(244,217,160,0.3)]"
                                  }`}
                                  aria-label={`Go to slide ${i + 1}`}
                                />
                              ))}
                            </div>
                          )}

                        </div>
                      );
                    })()
                  ) : null}

                </div>

              </div>
            </div>


          </div>
        </div>
      </section>

      {/* ================= CURATED EDITORIAL DEPARTMENT CARDS ================= */}
      <section className="py-20 lg:py-24 px-4 sm:px-6 lg:px-12 border-b border-[rgba(244,217,160,0.16)] text-[#F7F1E5] relative overflow-hidden">
        {/* Soft Amber Glow Behind Panels */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[54rem] h-[24rem] bg-[#C8792C]/18 rounded-full blur-[130px] pointer-events-none" />
        <div className="max-w-7xl mx-auto relative z-10">
          
          <div className="mb-12 text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[rgba(244,217,160,0.08)] border border-[rgba(244,217,160,0.25)] text-xs font-semibold uppercase tracking-[0.18em] text-[#F4D9A0] backdrop-blur-[20px]">
              <Sparkles className="h-3.5 w-3.5 text-[#C8792C]" /> Curated Departments
            </div>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#F4D9A0] tracking-tight">
              Explore Our Store Collections
            </h2>
            <p className="text-sm sm:text-base text-[#E8DCC8] leading-relaxed">
              From athletic footwear and sportswear to next-generation gadgets and daily accessories.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-7">
            
            {/* Category Card 1: Apparel & Footwear */}
            <Link
              href="/products?category=Footwear"
              className="group relative liquid-glass-card overflow-hidden p-6 flex flex-col justify-between h-76 hover:border-[rgba(244,217,160,0.45)] transition duration-500 hover:-translate-y-1.5"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#24190F] via-[#24190F]/65 to-transparent z-10" />
              <img
                src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80"
                alt="Apparel & Footwear"
                className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
              />
              <div className="relative z-20">
                <span className="px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] rounded-full bg-[rgba(91,70,50,0.75)] border border-[rgba(244,217,160,0.3)] text-[#F4D9A0] backdrop-blur-[20px]">
                  Fashion &amp; Footwear
                </span>
              </div>
              <div className="relative z-20 space-y-1.5">
                <h3 className="font-serif text-2xl font-semibold text-[#F4D9A0] group-hover:text-white transition">
                  Streetwear &amp; Kicks
                </h3>
                <p className="text-xs text-[#F7F1E5] flex items-center gap-1.5 font-medium">
                  Shop Apparel <ArrowRight className="h-3.5 w-3.5 text-[#C8792C] group-hover:translate-x-1 transition-transform" />
                </p>
              </div>
            </Link>

            {/* Category Card 2: Tech & Electronics */}
            <Link
              href="/products?category=Powerbank"
              className="group relative liquid-glass-card overflow-hidden p-6 flex flex-col justify-between h-76 hover:border-[rgba(244,217,160,0.45)] transition duration-500 hover:-translate-y-1.5"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#24190F] via-[#24190F]/65 to-transparent z-10" />
              <img
                src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80"
                alt="Tech & Electronics"
                className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
              />
              <div className="relative z-20">
                <span className="px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] rounded-full bg-[rgba(91,70,50,0.75)] border border-[rgba(244,217,160,0.3)] text-[#F4D9A0] backdrop-blur-[20px]">
                  Tech &amp; Innovation
                </span>
              </div>
              <div className="relative z-20 space-y-1.5">
                <h3 className="font-serif text-2xl font-semibold text-[#F4D9A0] group-hover:text-white transition">
                  Next-Gen Devices
                </h3>
                <p className="text-xs text-[#F7F1E5] flex items-center gap-1.5 font-medium">
                  Shop Tech <ArrowRight className="h-3.5 w-3.5 text-[#C8792C] group-hover:translate-x-1 transition-transform" />
                </p>
              </div>
            </Link>

            {/* Category Card 3: Sports & Athletics */}
            <Link
              href="/products?category=Cricket"
              className="group relative liquid-glass-card overflow-hidden p-6 flex flex-col justify-between h-76 hover:border-[rgba(244,217,160,0.45)] transition duration-500 hover:-translate-y-1.5"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#24190F] via-[#24190F]/65 to-transparent z-10" />
              <img
                src="https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=800&q=80"
                alt="Sports & Equipment"
                className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
              />
              <div className="relative z-20">
                <span className="px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] rounded-full bg-[rgba(91,70,50,0.75)] border border-[rgba(244,217,160,0.3)] text-[#F4D9A0] backdrop-blur-[20px]">
                  Sports &amp; Active
                </span>
              </div>
              <div className="relative z-20 space-y-1.5">
                <h3 className="font-serif text-2xl font-semibold text-[#F4D9A0] group-hover:text-white transition">
                  Pro Athletic Gear
                </h3>
                <p className="text-xs text-[#F7F1E5] flex items-center gap-1.5 font-medium">
                  Shop Sports <ArrowRight className="h-3.5 w-3.5 text-[#C8792C] group-hover:translate-x-1 transition-transform" />
                </p>
              </div>
            </Link>

            {/* Category Card 4: Essentials & Accessories */}
            <Link
              href="/products?category=Fitness"
              className="group relative liquid-glass-card overflow-hidden p-6 flex flex-col justify-between h-76 hover:border-[rgba(244,217,160,0.45)] transition duration-500 hover:-translate-y-1.5"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#24190F] via-[#24190F]/65 to-transparent z-10" />
              <img
                src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80"
                alt="Fitness & Accessories"
                className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
              />
              <div className="relative z-20">
                <span className="px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] rounded-full bg-[rgba(91,70,50,0.75)] border border-[rgba(244,217,160,0.3)] text-[#F4D9A0] backdrop-blur-[20px]">
                  Lifestyle &amp; Fitness
                </span>
              </div>
              <div className="relative z-20 space-y-1.5">
                <h3 className="font-serif text-2xl font-semibold text-[#F4D9A0] group-hover:text-white transition">
                  Daily Essentials
                </h3>
                <p className="text-xs text-[#F7F1E5] flex items-center gap-1.5 font-medium">
                  Shop Lifestyle <ArrowRight className="h-3.5 w-3.5 text-[#C8792C] group-hover:translate-x-1 transition-transform" />
                </p>
              </div>
            </Link>

          </div>
        </div>
      </section>

      {/* ================= SERVICE & TRUST BLOCKS ================= */}
      <section className="py-16 lg:py-20 px-4 sm:px-6 lg:px-12 border-b border-[rgba(244,217,160,0.16)] text-[#F7F1E5] relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[48rem] h-[16rem] bg-[#C8792C]/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-7 relative z-10">
          
          <div className="liquid-glass-card p-6 hover:border-[rgba(244,217,160,0.45)] transition duration-300 space-y-3 group">
            <div className="w-12 h-12 rounded-2xl bg-[rgba(200,121,44,0.22)] border border-[rgba(244,217,160,0.25)] text-[#F4D9A0] flex items-center justify-center group-hover:scale-105 transition">
              <Truck className="h-5 w-5" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-[#F4D9A0]">24-Hour Express Dispatch</h3>
            <p className="text-xs text-[#E8DCC8] leading-relaxed">Shipped within 24h with live SMS tracking</p>
          </div>

          <div className="liquid-glass-card p-6 hover:border-[rgba(244,217,160,0.45)] transition duration-300 space-y-3 group">
            <div className="w-12 h-12 rounded-2xl bg-[rgba(200,121,44,0.22)] border border-[rgba(244,217,160,0.25)] text-[#F4D9A0] flex items-center justify-center group-hover:scale-105 transition">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-[#F4D9A0]">1-Year Official Warranty</h3>
            <p className="text-xs text-[#E8DCC8] leading-relaxed">100% authentic tech with brand coverage</p>
          </div>

          <div className="liquid-glass-card p-6 hover:border-[rgba(244,217,160,0.45)] transition duration-300 space-y-3 group">
            <div className="w-12 h-12 rounded-2xl bg-[rgba(200,121,44,0.22)] border border-[rgba(244,217,160,0.25)] text-[#F4D9A0] flex items-center justify-center group-hover:scale-105 transition">
              <RotateCcw className="h-5 w-5" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-[#F4D9A0]">7-Day Easy Exchange</h3>
            <p className="text-xs text-[#E8DCC8] leading-relaxed">Hassle-free return policy &amp; instant refunds</p>
          </div>

          <div className="liquid-glass-card p-6 hover:border-[rgba(244,217,160,0.45)] transition duration-300 space-y-3 group">
            <div className="w-12 h-12 rounded-2xl bg-[rgba(200,121,44,0.22)] border border-[rgba(244,217,160,0.25)] text-[#F4D9A0] flex items-center justify-center group-hover:scale-105 transition">
              <BadgeCheck className="h-5 w-5" />
            </div>
            <h3 className="font-serif font-semibold text-lg text-[#F4D9A0]">256-Bit Encrypted Payments</h3>
            <p className="text-xs text-[#E8DCC8] leading-relaxed">PCI-DSS compliant via Razorpay, UPI &amp; COD</p>
          </div>


        </div>
      </section>
    </>
  );
}

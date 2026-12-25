"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { BadgeCheck, ArrowRight, Star } from "lucide-react";
import { getApiBaseUrl } from "@/lib/apiBase";
import { getValidImageUrl } from "@/lib/getImageUrl";
import { useCurrency } from "@/app/context/CurrencyContext";
import GlassCard from "@/components/motion/GlassCard";
import { WARM_BLUR_DATA_URL } from "@/components/motion/blurPlaceholder";

type Product = {
  _id: string;
  title: string;
  description?: string;
  category?: string;
  price: number;
  mrp?: number;
  images?: string[];
  brand?: string;
  soldCount?: number;
  averageRating?: number;
};

const EASE_LUXE = [0.22, 1, 0.36, 1] as const;

export default function BestSellers() {
  const [products, setProducts] = useState<Product[]>([]);
  const { formatPrice } = useCurrency();
  const API = getApiBaseUrl();

  useEffect(() => {
    const loadBestSellers = async () => {
      try {
        const res = await fetch(`${API}/api/products/best-sellers`);
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setProducts(data.slice(0, 4));
          return;
        }
        const fallbackRes = await fetch(`${API}/api/products`);
        const fallbackData = await fallbackRes.json();
        if (Array.isArray(fallbackData) && fallbackData.length > 0) {
          const ranked = [...fallbackData].sort(
            (a, b) => (b.averageRating || 0) - (a.averageRating || 0)
          );
          setProducts(ranked.slice(0, 4));
          return;
        }
        setProducts([]);
      } catch {
        setProducts([]);
      }
    };
    loadBestSellers();
  }, [API]);

  if (products.length === 0) {
    return (
      <section className="w-full py-20 px-4 sm:px-6 text-text relative overflow-x-clip">
        <div className="max-w-2xl mx-auto">
          <GlassCard className="p-10 text-center space-y-3">
            <h2 className="relative z-10 font-serif text-3xl font-semibold text-heading">
              Best Seller Flagships
            </h2>
            <p className="relative z-10 text-sm text-text/82 leading-relaxed">
              Top performing equipment &amp; flagship gear will appear here as
              orders roll in.
            </p>
          </GlassCard>
        </div>
      </section>
    );
  }

  const isSingle = products.length === 1;
  const gridClass =
    products.length === 2
      ? "grid grid-cols-1 sm:grid-cols-2 gap-7 max-w-4xl mx-auto"
      : products.length === 3
      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
      : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7";

  return (
    <section className="w-full py-20 lg:py-28 text-text relative overflow-x-clip">
      {/* Drifting Ambient Orbs behind Best Seller Glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[54rem] h-[26rem] rounded-full bg-bestseller-glow opacity-80 orb-drift-a"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/4 w-[28rem] h-[22rem] bg-hero-orb-champagne opacity-55 rounded-full orb-drift-b"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.65, ease: EASE_LUXE }}
          className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6"
        >
          <div className="space-y-3">
            <div className="liquid-glass-pill inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-heading text-[11px] font-semibold uppercase tracking-[0.2em]">
              <BadgeCheck className="h-3.5 w-3.5 text-accent" />
              <span>Highest Demand &amp; Community Choice</span>
            </div>
            <h2
              className="font-serif font-semibold text-heading tracking-tight"
              style={{ fontSize: "clamp(2rem, 3.8vw, 3.1rem)" }}
            >
              Best Seller Flagships
            </h2>
            <p className="text-sm sm:text-base text-text/88 max-w-xl leading-relaxed">
              Signature pieces loved by thousands of verified store customers
            </p>
          </div>

          <Link
            href="/products?sort=popular"
            className="liquid-glass-pill inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold text-heading hover:bg-accent hover:text-on-accent hover:border-accent transition-all duration-300 group self-start sm:self-auto"
          >
            <span>Explore All Best Sellers</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />
          </Link>
        </motion.div>

        {/* Single-product centered wide showcase OR 2–4 column responsive grid */}
        {isSingle ? (
          (() => {
            const p = products[0];
            const image = getValidImageUrl(p.images?.[0], p.category);
            const discount =
              p.mrp && p.mrp > p.price
                ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
                : 0;

            return (
              <motion.div
                initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.72, ease: EASE_LUXE }}
                className="max-w-4xl mx-auto"
              >
                <Link href={`/products/${p._id}`} className="group block">
                  <GlassCard className="p-4 sm:p-7 md:p-8 hover:-translate-y-1.5 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-center">
                    {/* Warm Photo Frame */}
                    <div className="relative z-10 md:col-span-6 w-full h-52 sm:h-64 md:h-72 bg-surface-soft rounded-[16px] overflow-hidden border border-border-divider">
                      <Image
                        src={image}
                        alt={p.title}
                        fill
                        loading="lazy"
                        sizes="(max-width: 768px) 92vw, 440px"
                        placeholder="blur"
                        blurDataURL={WARM_BLUR_DATA_URL}
                        className="object-cover warm-photo transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-bg-deep/85 via-bg/20 to-transparent pointer-events-none"
                      />
                      <span className="absolute top-3 left-3 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] rounded-full bg-badge text-on-accent shadow-md inline-flex items-center gap-1">
                        <BadgeCheck className="h-3 w-3" /> Best Seller
                      </span>
                      {discount > 0 && (
                        <span className="absolute top-3 right-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] rounded-full bg-badge text-on-accent shadow-md">
                          {discount}% OFF
                        </span>
                      )}
                    </div>

                    {/* Editorial Details */}
                    <div className="relative z-10 md:col-span-6 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-[0.18em]">
                          <span className="text-heading/82">
                            {p.brand || "IONYX"}
                            {p.category ? ` • ${p.category}` : ""}
                          </span>
                          {p.averageRating != null && p.averageRating > 0 && (
                            <span className="flex items-center gap-1 text-heading">
                              <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                              {p.averageRating}
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-heading leading-snug line-clamp-2">
                          {p.title}
                        </h3>
                        {p.description && (
                          <p className="text-sm text-text/85 leading-relaxed line-clamp-3">
                            {p.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-border-muted flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-baseline gap-2.5">
                          <span className="text-2xl sm:text-3xl font-semibold text-heading">
                            {formatPrice(p.price)}
                          </span>
                          {p.mrp && p.mrp > p.price && (
                            <span className="text-sm text-heading/70 line-through">
                              {formatPrice(p.mrp)}
                            </span>
                          )}
                        </div>

                        <span className="amber-shine-btn inline-flex items-center gap-2 bg-btn-primary group-hover:bg-btn-primary-hover text-btn-primary-fg font-bold text-xs min-h-[44px] px-6 py-2.5 rounded-[14px] shadow-cta-sm transition-all duration-300">
                          <span className="relative z-10">View Flagship</span>
                          <ArrowRight className="h-4 w-4 relative z-10 group-hover:translate-x-1 transition-transform duration-300" />
                        </span>
                      </div>
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            );
          })()
        ) : (
          <div className={gridClass}>
            {products.map((p, idx) => {
              const image = getValidImageUrl(p.images?.[0], p.category);
              const discount =
                p.mrp && p.mrp > p.price
                  ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
                  : 0;

              return (
                <motion.div
                  key={p._id}
                  initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
                  whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{
                    duration: 0.65,
                    delay: idx * 0.08,
                    ease: EASE_LUXE,
                  }}
                >
                  <Link href={`/products/${p._id}`} className="group block h-full">
                    <GlassCard className="p-5 hover:-translate-y-1.5 flex flex-col justify-between h-full">
                      <div className="relative z-10">
                        <div className="w-full h-56 bg-surface-soft rounded-[14px] overflow-hidden mb-4 relative border border-border-subtle">
                          <Image
                            src={image}
                            alt={p.title}
                            fill
                            loading="lazy"
                            sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 24vw"
                            placeholder="blur"
                            blurDataURL={WARM_BLUR_DATA_URL}
                            className="object-cover warm-photo transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-bg-deep/80 via-bg/15 to-transparent pointer-events-none"
                          />
                          <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] rounded-full bg-badge text-on-accent shadow-md flex items-center gap-1">
                            <BadgeCheck className="h-3 w-3" /> Best Seller
                          </span>
                          {discount > 0 && (
                            <span className="absolute top-3 right-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] rounded-full bg-badge text-on-accent shadow-md">
                              {discount}% OFF
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] mb-1.5">
                          <span className="text-heading/82">
                            {p.brand || "IONYX"}
                          </span>
                          {p.averageRating != null && p.averageRating > 0 && (
                            <span className="flex items-center gap-1 text-heading">
                              <Star className="h-3 w-3 fill-accent text-accent" />
                              {p.averageRating}
                            </span>
                          )}
                        </div>

                        <h3 className="font-serif text-lg font-semibold text-heading line-clamp-2 group-hover:text-text transition-colors leading-snug">
                          {p.title}
                        </h3>
                      </div>

                      <div className="relative z-10 mt-4 pt-3 border-t border-border-muted flex items-baseline justify-between">
                        <span className="text-lg font-semibold text-heading">
                          {formatPrice(p.price)}
                        </span>
                        {p.mrp && p.mrp > p.price && (
                          <span className="text-xs text-heading/70 line-through">
                            {formatPrice(p.mrp)}
                          </span>
                        )}
                      </div>
                    </GlassCard>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

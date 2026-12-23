"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight } from "lucide-react";
import { getApiBaseUrl } from "@/lib/apiBase";
import { getValidImageUrl } from "@/lib/getImageUrl";
import { useCurrency } from "@/app/context/CurrencyContext";
import GlassCard from "@/components/motion/GlassCard";
import { WARM_BLUR_DATA_URL } from "@/components/motion/blurPlaceholder";

type Product = {
  _id: string;
  title: string;
  category?: string;
  price: number;
  mrp?: number;
  images?: string[];
  brand?: string;
};

const EASE_LUXE = [0.22, 1, 0.36, 1] as const;

export default function RecentlyAddedCarousel() {
  const [products, setProducts] = useState<Product[]>([]);
  const { formatPrice } = useCurrency();
  const API = getApiBaseUrl();

  useEffect(() => {
    fetch(`${API}/api/products/recent`)
      .then((res) => res.json())
      .then((data) => setProducts(Array.isArray(data) ? data.slice(0, 4) : []))
      .catch(() => setProducts([]));
  }, [API]);

  if (products.length === 0) return null;

  const gridClass =
    products.length === 1
      ? "grid grid-cols-1 max-w-md mx-auto"
      : products.length === 2
      ? "grid grid-cols-1 sm:grid-cols-2 gap-7 max-w-4xl mx-auto"
      : products.length === 3
      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
      : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7";

  return (
    <section className="w-full py-20 lg:py-24 text-[#F7EFE3] border-b border-[rgba(244,217,160,0.16)] relative overflow-x-clip">
      {/* Ambient Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[52rem] h-[24rem] rounded-full bg-[radial-gradient(circle,rgba(200,121,44,0.2),rgba(244,217,160,0.08)_50%,transparent_72%)] blur-[120px] orb-drift-b"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.65, ease: EASE_LUXE }}
          className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6"
        >
          <div className="space-y-3">
            <div className="liquid-glass-pill inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[#F4D9A0] text-[11px] font-semibold uppercase tracking-[0.2em]">
              <Sparkles className="h-3.5 w-3.5 text-[#C8792C]" />
              <span>Latest Arrivals</span>
            </div>
            <h2
              className="font-serif font-semibold text-[#F4D9A0] tracking-tight"
              style={{ fontSize: "clamp(2rem, 3.8vw, 3.1rem)" }}
            >
              Recently Added Products
            </h2>
            <p className="text-sm sm:text-base text-[#F7EFE3]/88 max-w-xl leading-relaxed">
              Fresh equipment, apparel &amp; tech accessories curated in the
              last 7 days
            </p>
          </div>

          <Link
            href="/products"
            className="liquid-glass-pill inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold text-[#F4D9A0] hover:bg-[#C8792C] hover:text-[#23170D] hover:border-[#C8792C] transition-all duration-300 group self-start sm:self-auto"
          >
            <span>View All Products</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />
          </Link>
        </motion.div>

        {/* GRID */}
        <div className={gridClass}>
          {products.map((p, idx) => {
            const image = getValidImageUrl(p.images?.[0], p.category);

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
                      <div className="w-full h-56 bg-[rgba(59,44,30,0.5)] rounded-[14px] overflow-hidden mb-4 relative border border-[rgba(244,217,160,0.16)]">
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
                          className="absolute inset-0 bg-gradient-to-t from-[#3B2C1E]/80 via-[#5B4632]/15 to-transparent pointer-events-none"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] rounded-full bg-[#C8792C] text-[#23170D] shadow-md">
                          New
                        </span>
                      </div>

                      {p.brand && (
                        <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#F4D9A0]/82 block mb-1.5">
                          {p.brand}
                        </span>
                      )}
                      <h3 className="font-serif text-lg font-semibold text-[#F4D9A0] line-clamp-2 group-hover:text-[#F7EFE3] transition-colors leading-snug">
                        {p.title}
                      </h3>
                    </div>

                    <div className="relative z-10 mt-4 pt-3 border-t border-[rgba(244,217,160,0.2)] flex items-baseline justify-between">
                      <span className="text-lg font-semibold text-[#F4D9A0]">
                        {formatPrice(p.price)}
                      </span>
                      {p.mrp && p.mrp > p.price && (
                        <span className="text-xs text-[#F4D9A0]/70 line-through">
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
      </div>
    </section>
  );
}

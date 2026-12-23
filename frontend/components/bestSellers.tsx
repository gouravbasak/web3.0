"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, ArrowRight, Star } from "lucide-react";
import { getApiBaseUrl } from "@/lib/apiBase";
import { useCurrency } from "@/app/context/CurrencyContext";

type Product = {
  _id: string;
  title: string;
  price: number;
  mrp?: number;
  images?: string[];
  brand?: string;
  soldCount?: number;
  averageRating?: number;
};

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
        // Fallback to top catalog items if no sales-ranked best sellers exist yet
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
      <section className="w-full py-20 text-[#F7F1E5]">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="font-serif text-3xl font-semibold text-[#F4D9A0]">
            Best Seller Flagships
          </h2>
          <p className="text-sm text-[#E8DCC8] mt-3">
            Top performing equipment &amp; flagship gear will shine here as orders roll in.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full py-20 lg:py-28 text-[#F7F1E5] relative overflow-hidden">
      {/* Soft Amber Radial Glow Behind Panels */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[52rem] h-[24rem] bg-[#C8792C]/18 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[28rem] h-[28rem] bg-[#F4D9A0]/8 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        
        {/* Header */}
        <div className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[rgba(244,217,160,0.08)] border border-[rgba(244,217,160,0.25)] text-[#F4D9A0] text-xs font-semibold uppercase tracking-[0.18em] backdrop-blur-[20px]">
              <BadgeCheck className="h-3.5 w-3.5 text-[#C8792C]" />
              Highest Demand &amp; Community Choice
            </div>
            <h2 className="font-serif text-3xl md:text-5xl font-semibold text-[#F4D9A0] tracking-tight">
              Best Seller Flagships
            </h2>
            <p className="text-sm sm:text-base text-[#E8DCC8] max-w-xl leading-relaxed">
              Signature pieces loved by thousands of verified store customers
            </p>
          </div>

          <Link
            href="/products?sort=popular"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[rgba(244,217,160,0.08)] border border-[rgba(244,217,160,0.25)] text-sm font-semibold text-[#F4D9A0] hover:bg-[#C8792C] hover:text-[#1E140A] hover:border-[#C8792C] transition-all duration-300 group self-start sm:self-auto"
          >
            Explore All Best Sellers <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-7">
          {products.map((p) => {
            const image = p.images?.[0] || "/placeholder.png";

            return (
              <Link key={p._id} href={`/products/${p._id}`} className="group">
                <div className="liquid-glass-card p-5 transition-all duration-500 hover:border-[rgba(244,217,160,0.45)] hover:-translate-y-1.5 flex flex-col justify-between h-full">
                  <div>
                    {/* IMAGE */}
                    <div className="w-full h-56 bg-[#3D2E20]/70 rounded-[14px] overflow-hidden mb-4 relative border border-[rgba(244,217,160,0.12)]">
                      <img
                        src={image}
                        alt={p.title}
                        className="w-full h-full object-cover transform transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-[#C8792C] text-[#1E140A] shadow-md flex items-center gap-1">
                        <BadgeCheck className="h-3 w-3" /> Best Seller
                      </span>
                    </div>

                    {/* BRAND & TITLE */}
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] mb-1">
                      <span className="text-[#F4D9A0]/85">{p.brand || "IONYX"}</span>
                      {p.averageRating && (
                        <span className="flex items-center gap-1 text-[#F4D9A0]">
                          <Star className="h-3 w-3 fill-[#C8792C] text-[#C8792C]" /> {p.averageRating}
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-lg font-semibold text-[#F4D9A0] line-clamp-1 group-hover:text-white transition-colors">
                      {p.title}
                    </h3>
                  </div>

                  {/* PRICE */}
                  <div className="mt-4 pt-3 border-t border-[rgba(244,217,160,0.18)] flex items-baseline justify-between">
                    <span className="text-lg font-semibold text-[#F7F1E5]">
                      {formatPrice(p.price)}
                    </span>
                    {p.mrp && p.mrp > p.price && (
                      <span className="text-xs text-[#D6C6AE]/75 line-through">
                        {formatPrice(p.mrp)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

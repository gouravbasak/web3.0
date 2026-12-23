"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { getApiBaseUrl } from "@/lib/apiBase";
import { useCurrency } from "@/app/context/CurrencyContext";

type Product = {
  _id: string;
  title: string;
  price: number;
  mrp?: number;
  images?: string[];
  brand?: string;
};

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

  return (
    <section className="w-full py-20 lg:py-24 text-[#F7F1E5] border-b border-[rgba(244,217,160,0.16)] relative overflow-hidden">
      {/* Soft Amber Radial Glow Behind Panels */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[52rem] h-[24rem] bg-[#C8792C]/18 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute top-0 right-1/4 w-[28rem] h-[28rem] bg-[#F4D9A0]/8 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        {/* HEADER */}
        <div className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[rgba(244,217,160,0.08)] border border-[rgba(244,217,160,0.25)] text-[#F4D9A0] text-xs font-semibold uppercase tracking-[0.18em] backdrop-blur-[20px]">
              <Sparkles className="h-3.5 w-3.5 text-[#C8792C]" />
              Latest Arrivals
            </div>
            <h2 className="font-serif text-3xl md:text-5xl font-semibold text-[#F4D9A0] tracking-tight">
              Recently Added Products
            </h2>
            <p className="text-sm sm:text-base text-[#E8DCC8] max-w-xl leading-relaxed">
              Fresh equipment, apparel &amp; tech accessories curated in the last 7 days
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[rgba(244,217,160,0.08)] border border-[rgba(244,217,160,0.25)] text-sm font-semibold text-[#F4D9A0] hover:bg-[#C8792C] hover:text-[#1E140A] hover:border-[#C8792C] transition-all duration-300 group self-start sm:self-auto"
          >
            View All Products <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* GRID — 4 PRODUCTS */}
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
                      <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-[#C8792C] text-[#1E140A] shadow-md">
                        New
                      </span>
                    </div>

                    {/* BRAND & TITLE */}
                    {p.brand && (
                      <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#F4D9A0]/85 block mb-1">
                        {p.brand}
                      </span>
                    )}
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

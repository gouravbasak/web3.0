"use client";

import Link from "next/link";
import { ShieldCheck, Lock, MapPin, Mail, Phone, Scale } from "lucide-react";

export default function Footer() {
  return (
    <footer className="w-full bg-gradient-to-b from-[#4A3726] to-[#3B2C1E] text-[#F7EFE3] border-t border-[rgba(244,217,160,0.22)] relative overflow-x-clip">
      {/* Subtle Ambient Amber Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[50rem] h-48 bg-[#C8792C]/14 rounded-full blur-[110px]"
      />

      {/* ================= MAIN FOOTER CONTENT ================= */}
      <div className="py-16 px-4 sm:px-6 lg:px-12 max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10">
          {/* COLUMN 1: BRAND & REGISTERED ENTITY */}
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-block min-h-[44px] leading-[44px] focus-visible:outline-2 focus-visible:outline-[#C8792C] rounded"
            >
              <span className="font-serif text-3xl font-semibold tracking-wider text-[#F4D9A0]">
                IONYX
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-[#F7EFE3]/82 leading-relaxed">
              Premium consumer gear, electronics, and lifestyle apparel designed
              for supreme performance.
            </p>

            <div className="pt-3 text-xs text-[#F7EFE3]/82 space-y-2 border-t border-[rgba(244,217,160,0.18)]">
              <p className="font-semibold text-[#F4D9A0]">
                IONYX Technologies &amp; Retail
              </p>
              <p className="flex items-start gap-2 text-xs text-[#F7EFE3]/80">
                <MapPin className="h-3.5 w-3.5 mt-0.5 text-[#C8792C] shrink-0" />
                <span>Registered Office: West Bengal, India</span>
              </p>
              <p className="flex items-center gap-2 text-xs text-[#F7EFE3]/80">
                <Mail className="h-3.5 w-3.5 text-[#C8792C] shrink-0" />
                <span>support@ionyx.com</span>
              </p>
              <p className="flex items-center gap-2 text-xs text-[#F7EFE3]/80">
                <Phone className="h-3.5 w-3.5 text-[#C8792C] shrink-0" />
                <span>+91 7583998120 (Mon–Sat, 10 AM–6 PM)</span>
              </p>
            </div>
          </div>

          {/* COLUMN 2: STORE DEPARTMENTS */}
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-semibold tracking-wide text-[#F4D9A0]">
              Store Catalog
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#F7EFE3]/84">
              <li>
                <Link
                  href="/products"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  All Products Catalog
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Footwear"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Footwear &amp; Apparel
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Powerbank"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Power &amp; Electronics
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Mousepad"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Gaming &amp; Accessories
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Cricket"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Sports Equipment
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 3: CUSTOMER SUPPORT */}
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-semibold tracking-wide text-[#F4D9A0]">
              Customer Support
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#F7EFE3]/84">
              <li>
                <Link
                  href="/track-order"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link
                  href="/profile"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Customer Account
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Shopping Cart &amp; Checkout
                </Link>
              </li>
              <li>
                <Link
                  href="/terms#refund"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Return &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms#shipping"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Shipping &amp; Delivery Terms
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4: LEGAL, CONSUMER & GRIEVANCE */}
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-semibold tracking-wide text-[#F4D9A0]">
              Legal &amp; Policies
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#F7EFE3]/84">
              <li>
                <Link
                  href="/terms"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors"
                >
                  Privacy Policy (DPDP Act)
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy#grievance"
                  className="inline-flex items-center min-h-[28px] gap-1.5 hover:text-[#F4D9A0] transition-colors"
                >
                  <Scale className="h-3.5 w-3.5 text-[#C8792C]" />
                  <span>Grievance Officer (IT Rules)</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="inline-flex items-center min-h-[28px] hover:text-[#F4D9A0] transition-colors text-[#F4D9A0]/74"
                >
                  Staff &amp; Admin Portal
                </Link>
              </li>
            </ul>

            <div className="pt-3 space-y-1.5 text-xs text-[#F7EFE3]/84 border-t border-[rgba(244,217,160,0.18)]">
              <span className="flex items-center gap-1.5 font-semibold text-[#F4D9A0]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C8792C]" /> 100%
                Genuine Products
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#C8792C]" /> RBI &amp; SSL
                Compliant Payments
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM COPYRIGHT BAR (with WhatsApp safe clearance) ================= */}
      <div className="border-t border-[rgba(244,217,160,0.18)] pt-6 pb-24 sm:pb-7 px-4 sm:px-6 lg:px-12 bg-[#332519]/90 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 sm:pr-20 text-xs text-[#F7EFE3]/82">
          <div className="text-center sm:text-left">
            © {new Date().getFullYear()}{" "}
            <span className="font-semibold text-[#F4D9A0]">IONYX Store</span>.
            All prices are in INR and inclusive of applicable taxes.
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {[
              { src: "/visa.svg", alt: "Visa" },
              { src: "/mastercard.svg", alt: "Mastercard" },
              { src: "/americanexpress.svg", alt: "American Express" },
              { src: "/paypal.svg", alt: "PayPal" },
            ].map((card) => (
              <span
                key={card.alt}
                className="liquid-glass-pill px-2.5 py-1.5 rounded-[10px] inline-flex items-center justify-center"
              >
                <img
                  src={card.src}
                  alt={card.alt}
                  className="h-4 w-auto object-contain sepia-[0.3] saturate-75 brightness-95"
                />
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

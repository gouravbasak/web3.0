"use client";

import Link from "next/link";
import { ShieldCheck, Lock, MapPin, Mail, Phone, Scale } from "lucide-react";

export default function Footer() {
  return (
    <footer className="w-full bg-footer-gradient text-text border-t border-border relative overflow-x-clip">
      {/* Subtle Ambient Amber Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[50rem] h-48 bg-bestseller-glow opacity-60 rounded-full"
      />

      {/* ================= MAIN FOOTER CONTENT ================= */}
      <div className="py-16 px-4 sm:px-6 lg:px-12 max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10">
          {/* COLUMN 1: BRAND & REGISTERED ENTITY */}
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-block min-h-[44px] leading-[44px] focus-visible:outline-2 focus-visible:outline-accent rounded"
            >
              <span className="font-serif text-3xl font-semibold tracking-wider text-heading">
                IONYX
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-text/82 leading-relaxed">
              Premium consumer gear, electronics, and lifestyle apparel designed
              for supreme performance.
            </p>

            <div className="pt-3 text-xs text-text/82 space-y-2 border-t border-border-divider">
              <p className="font-semibold text-heading">
                IONYX Technologies &amp; Retail
              </p>
              <p className="flex items-start gap-2 text-xs text-text/80">
                <MapPin className="h-3.5 w-3.5 mt-0.5 text-accent shrink-0" />
                <span>Registered Office: West Bengal, India</span>
              </p>
              <p className="flex items-center gap-2 text-xs text-text/80">
                <Mail className="h-3.5 w-3.5 text-accent shrink-0" />
                <span>support@ionyx.com</span>
              </p>
              <p className="flex items-center gap-2 text-xs text-text/80">
                <Phone className="h-3.5 w-3.5 text-accent shrink-0" />
                <span>+91 7583998120 (Mon–Sat, 10 AM–6 PM)</span>
              </p>
            </div>
          </div>

          {/* COLUMN 2: STORE DEPARTMENTS */}
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-semibold tracking-wide text-heading">
              Store Catalog
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-text/84">
              <li>
                <Link
                  href="/products"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  All Products Catalog
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Footwear"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Footwear &amp; Apparel
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Powerbank"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Power &amp; Electronics
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Mousepad"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Gaming &amp; Accessories
                </Link>
              </li>
              <li>
                <Link
                  href="/products?category=Cricket"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Sports Equipment
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 3: CUSTOMER SUPPORT */}
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-semibold tracking-wide text-heading">
              Customer Support
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-text/84">
              <li>
                <Link
                  href="/track-order"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link
                  href="/profile"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Customer Account
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Shopping Cart &amp; Checkout
                </Link>
              </li>
              <li>
                <Link
                  href="/terms#refund"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Return &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms#shipping"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Shipping &amp; Delivery Terms
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4: LEGAL, CONSUMER & GRIEVANCE */}
          <div className="space-y-3">
            <h4 className="font-serif text-lg font-semibold tracking-wide text-heading">
              Legal &amp; Policies
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-text/84">
              <li>
                <Link
                  href="/terms"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors"
                >
                  Privacy Policy (DPDP Act)
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy#grievance"
                  className="inline-flex items-center min-h-[28px] gap-1.5 hover:text-heading transition-colors"
                >
                  <Scale className="h-3.5 w-3.5 text-accent" />
                  <span>Grievance Officer (IT Rules)</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="inline-flex items-center min-h-[28px] hover:text-heading transition-colors text-heading/74"
                >
                  Staff &amp; Admin Portal
                </Link>
              </li>
            </ul>

            <div className="pt-3 space-y-1.5 text-xs text-text/84 border-t border-border-divider">
              <span className="flex items-center gap-1.5 font-semibold text-heading">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" /> 100%
                Genuine Products
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-accent" /> RBI &amp; SSL
                Compliant Payments
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= BOTTOM COPYRIGHT BAR (with WhatsApp safe clearance) ================= */}
      <div className="border-t border-border-divider pt-6 pb-24 sm:pb-7 px-4 sm:px-6 lg:px-12 bg-footer-bar relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 sm:pr-20 text-xs text-text/82">
          <div className="text-center sm:text-left">
            © {new Date().getFullYear()}{" "}
            <span className="font-semibold text-heading">IONYX Store</span>.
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

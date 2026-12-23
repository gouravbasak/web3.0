"use client";

import Link from "next/link";
import { ShieldCheck, Lock, MapPin, Mail, Phone, Scale } from "lucide-react";

export default function Footer() {
  return (
    <footer className="w-full bg-[#4A3828] text-[#F7F1E5] border-t border-[rgba(244,217,160,0.22)] relative overflow-hidden">
      {/* Subtle Amber Radial Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[48rem] h-48 bg-[#C8792C]/12 rounded-full blur-[110px] pointer-events-none" />

      {/* ================= MAIN ESSENTIAL FOOTER CONTENT ================= */}
      <div className="py-16 px-4 sm:px-6 lg:px-12 max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10">
          
          {/* COLUMN 1: BRAND & REGISTERED ENTITY */}
          <div className="space-y-4">
            <Link href="/" className="inline-block">
              <span className="font-serif text-3xl font-semibold tracking-wider text-[#F4D9A0]">
                IONYX
              </span>
            </Link>
            <p className="text-xs text-[#E8DCC8] leading-relaxed">
              Premium consumer gear, electronics, and lifestyle apparel designed for supreme performance.
            </p>
            
            <div className="pt-3 text-xs text-[#E8DCC8] space-y-2 border-t border-[rgba(244,217,160,0.18)]">
              <p className="font-semibold text-[#F4D9A0]">IONYX Technologies &amp; Retail</p>
              <p className="flex items-start gap-2 text-[11px] text-[#E8DCC8]">
                <MapPin className="h-3.5 w-3.5 mt-0.5 text-[#C8792C] shrink-0" />
                <span>Registered Office: West Bengal, India</span>
              </p>
              <p className="flex items-center gap-2 text-[11px] text-[#E8DCC8]">
                <Mail className="h-3.5 w-3.5 text-[#C8792C] shrink-0" />
                <span>support@ionyx.com</span>
              </p>
              <p className="flex items-center gap-2 text-[11px] text-[#E8DCC8]">
                <Phone className="h-3.5 w-3.5 text-[#C8792C] shrink-0" />
                <span>+91 7583998120 (Mon–Sat, 10 AM–6 PM)</span>
              </p>
            </div>
          </div>

          {/* COLUMN 2: STORE DEPARTMENTS */}
          <div className="space-y-3">
            <h4 className="font-serif text-base font-semibold tracking-wide text-[#F4D9A0]">Store Catalog</h4>
            <ul className="space-y-2.5 text-xs text-[#E8DCC8]">
              <li>
                <Link href="/products" className="hover:text-[#F4D9A0] transition">All Products Catalog</Link>
              </li>
              <li>
                <Link href="/products?category=Footwear" className="hover:text-[#F4D9A0] transition">Footwear &amp; Apparel</Link>
              </li>
              <li>
                <Link href="/products?category=Powerbank" className="hover:text-[#F4D9A0] transition">Power &amp; Electronics</Link>
              </li>
              <li>
                <Link href="/products?category=Mousepad" className="hover:text-[#F4D9A0] transition">Gaming &amp; Accessories</Link>
              </li>
              <li>
                <Link href="/products?category=Cricket" className="hover:text-[#F4D9A0] transition">Sports Equipment</Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 3: CUSTOMER SUPPORT */}
          <div className="space-y-3">
            <h4 className="font-serif text-base font-semibold tracking-wide text-[#F4D9A0]">Customer Support</h4>
            <ul className="space-y-2.5 text-xs text-[#E8DCC8]">
              <li>
                <Link href="/track-order" className="hover:text-[#F4D9A0] transition">Track Your Order</Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[#F4D9A0] transition">Customer Account</Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[#F4D9A0] transition">Shopping Cart &amp; Checkout</Link>
              </li>
              <li>
                <Link href="/terms#refund" className="hover:text-[#F4D9A0] transition">Return &amp; Refund Policy</Link>
              </li>
              <li>
                <Link href="/terms#shipping" className="hover:text-[#F4D9A0] transition">Shipping &amp; Delivery Terms</Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4: LEGAL, CONSUMER & GRIEVANCE */}
          <div className="space-y-3">
            <h4 className="font-serif text-base font-semibold tracking-wide text-[#F4D9A0]">Legal &amp; Policies</h4>
            <ul className="space-y-2.5 text-xs text-[#E8DCC8]">
              <li>
                <Link href="/terms" className="hover:text-[#F4D9A0] transition">Terms of Service</Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#F4D9A0] transition">Privacy Policy (DPDP Act)</Link>
              </li>
              <li>
                <Link href="/privacy#grievance" className="hover:text-[#F4D9A0] transition flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-[#C8792C]" />
                  Grievance Officer (IT Rules)
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-[#F4D9A0] transition text-[#D6C6AE]">Staff &amp; Admin Portal</Link>
              </li>
            </ul>

            <div className="pt-3 space-y-1.5 text-[11px] text-[#E8DCC8] border-t border-[rgba(244,217,160,0.18)]">
              <span className="flex items-center gap-1.5 font-semibold text-[#F4D9A0]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#C8792C]" /> 100% Genuine Products
              </span>
              <span className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#C8792C]" /> RBI &amp; SSL Compliant Payments
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* ================= BOTTOM COPYRIGHT BAR ================= */}
      <div className="border-t border-[rgba(244,217,160,0.18)] py-6 px-4 sm:px-6 lg:px-12 bg-[#3B2C1E]/85 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8DCC8]">
          
          <div>
            © {new Date().getFullYear()} <span className="font-semibold text-[#F4D9A0]">IONYX Store</span>. All prices are in INR and inclusive of applicable taxes.
          </div>

          <div className="flex items-center gap-4 opacity-90">
            <img src="/visa.svg" alt="Visa" className="h-5" />
            <img src="/mastercard.svg" alt="Mastercard" className="h-5" />
            <img src="/americanexpress.svg" alt="American Express" className="h-5" />
            <img src="/paypal.svg" alt="PayPal" className="h-5" />
          </div>

        </div>
      </div>

    </footer>
  );
}

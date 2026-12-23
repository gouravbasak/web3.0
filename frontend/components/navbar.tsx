"use client";

import { useState, useEffect, FormEvent } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useCart } from "../app/context/CartContext";
import { useWishlist } from "../app/context/WishlistContext";
import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { useDarkMode } from "@/lib/useDarkMode";
import { API_BASE } from "@/lib/apiBase";

/* ================= NAVBAR ================= */

export default function Navbar() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const { cart } = useCart();
  const { wishlistCount } = useWishlist();
  const { isDark, toggle } = useDarkMode();

  const productCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const isHome = pathname === "/";

  /* ---------- SCROLL EFFECT ---------- */
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* ---------- AUTH REAL-TIME SYNCHRONIZATION ---------- */
  useEffect(() => {
    const syncAuth = () => {
      const userStr = localStorage.getItem("user");

      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          setIsLoggedIn(true);
          setUserName(user.name || null);
        } catch (e) {
          setIsLoggedIn(false);
          setUserName(null);
        }
      } else {
        setIsLoggedIn(false);
        setUserName(null);
      }
    };

    // Initial check
    syncAuth();

    // Listen for storage events (cross-tab) & custom auth-change events
    window.addEventListener("storage", syncAuth);
    window.addEventListener("auth-change", syncAuth);

    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("auth-change", syncAuth);
    };
  }, []);

  /* ---------- SEARCH DEBOUNCE ---------- */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (pathname !== "/products") return;

    if (debouncedSearch === "") {
      router.push("/products");
      return;
    }

    router.push(`/products?q=${encodeURIComponent(debouncedSearch)}`);
  }, [debouncedSearch, pathname, router]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!search.trim()) return;
    router.push(`/products?q=${encodeURIComponent(search.trim())}`);
    setSearchOpen(false);
  };

  /* ---------- LOGOUT ---------- */
  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/api/auth/logout`, { method: 'POST', credentials: 'include' });
    } catch (e) {}
    localStorage.removeItem("user");
    setIsLoggedIn(false);
    setUserName(null);
    window.dispatchEvent(new Event("auth-change"));
    router.push("/login");
  };

  return (
    <header 
      className={`sticky top-0 z-50 w-full transition-all duration-500 text-[#F7EFE3] ${
        scrolled ? "liquid-glass-nav-scrolled" : "liquid-glass-nav"
      }`}
    >
      <nav
        aria-label="Main navigation"
        className={`mx-auto flex max-w-8xl items-center justify-between px-4 sm:px-6 lg:px-10 transition-all duration-500 ${
          scrolled ? "h-16" : "h-20"
        }`}
      >
        
        {/* LEFT - Logo as Text + All Products */}
        <div className="flex items-center gap-6">
          {/* Brief logo fade on load (<= 600ms, never blocks content) */}
          <motion.div
            initial={{ opacity: 0.2 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              href="/"
              className="flex items-center group min-h-[44px] px-1 focus-visible:outline-2 focus-visible:outline-[#C8792C] rounded-lg shrink-0"
            >
              <span className="font-serif text-2xl sm:text-3xl font-semibold tracking-wide text-[#F4D9A0] group-hover:text-[#F7EFE3] transition-colors duration-300">
                IONYX
              </span>
            </Link>
          </motion.div>

          {/* All Products Link with Champagne Growing Underline */}
          <Link 
            href="/products" 
            className={`hidden md:inline-flex items-center min-h-[44px] px-4 py-2 text-sm font-medium tracking-wide rounded-full relative transition-all duration-300 after:content-[''] after:absolute after:left-4 after:right-4 after:bottom-2 after:h-[1.5px] after:bg-[#F4D9A0] after:origin-left after:transition-transform after:duration-300 ${
              pathname === "/products" 
                ? "bg-[#C8792C] text-[#23170D] font-semibold after:scale-x-0 shadow-[0_6px_18px_rgba(200,121,44,0.35)]" 
                : "text-[#F7EFE3]/90 hover:text-[#F4D9A0] after:scale-x-0 hover:after:scale-x-100"
            }`}
          >
            All Products
          </Link>
        </div>

        {/* RIGHT SECTION */}
        <div className="flex items-center gap-2 sm:gap-3">

          {/* SEARCH - Desktop */}
          <div className="hidden md:block">
            <form onSubmit={handleSubmit} className="relative group" role="search">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="liquid-glass-pill w-64 min-h-[44px] pl-11 pr-4 py-2.5 rounded-full text-sm text-[#F7EFE3] placeholder:text-[#F4D9A0]/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8792C] focus:border-[#C8792C]/65 transition-all duration-300"
              />
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-85 group-hover:opacity-100 transition-opacity pointer-events-none">
                <img src="/search.png" alt="" aria-hidden="true" className="w-full h-full object-contain brightness-0 invert" />
              </div>
            </form>
          </div>

          {/* SEARCH - Mobile Toggle */}
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="liquid-glass-pill md:hidden h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center hover:border-[#C8792C]/65 hover:bg-[rgba(244,217,160,0.14)] transition-all duration-300 active:scale-95"
            aria-label="Search"
          >
            <img src="/search.png" alt="" aria-hidden="true" className="w-4 h-4 brightness-0 invert" />
          </button>

          {/* DARK MODE TOGGLE (hidden on homepage locked to Rich Mocha theme) */}
          {!isHome && (
            <button
              onClick={toggle}
              className="liquid-glass-pill h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center hover:border-[#C8792C]/65 hover:bg-[rgba(244,217,160,0.14)] transition-all duration-300 active:scale-95"
              aria-label="Toggle theme"
            >
              <img 
                src={isDark ? "/moon.png" : "/sun.png"} 
                alt={isDark ? "Dark mode" : "Light mode"} 
                className="w-4 h-4 brightness-0 invert" 
              />
            </button>
          )}

          {/* USER / LOGIN (kept in hamburger menu on <md to prevent mobile overflow) */}
          {isLoggedIn ? (
            <>
              <button
                onClick={() => router.push("/profile")}
                className="liquid-glass-pill hidden md:flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-[#F7EFE3] hover:border-[#C8792C]/65 hover:bg-[rgba(244,217,160,0.14)] transition-all duration-300 active:scale-95 group"
              >
                <div className="w-4 h-4 opacity-85 group-hover:opacity-100 transition-opacity">
                  <img src="/user.png" alt="" aria-hidden="true" className="w-full h-full object-contain brightness-0 invert" />
                </div>
                <span className="text-sm font-medium max-w-[100px] truncate">
                  {userName?.split(' ')[0] || "Profile"}
                </span>
              </button>
              <button
                onClick={handleLogout}
                className="liquid-glass-pill hidden md:flex h-11 w-11 min-h-[44px] min-w-[44px] rounded-full items-center justify-center hover:border-[#C8792C]/65 hover:bg-[rgba(244,217,160,0.14)] transition-all duration-300 active:scale-95 group"
                aria-label="Logout"
              >
                <img src="/logout.png" alt="" aria-hidden="true" className="w-4 h-4 brightness-0 invert opacity-85 group-hover:opacity-100 transition-opacity" />
              </button>
            </>
          ) : (
            <button
              onClick={() => router.push("/login")}
              className="liquid-glass-pill hidden md:inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full text-sm font-semibold text-[#F4D9A0] hover:bg-[#C8792C] hover:text-[#23170D] hover:border-[#C8792C] transition-all duration-300 active:scale-95"
            >
              Login
            </button>
          )}

          {/* WISHLIST (kept in hamburger menu on <md to prevent mobile overflow) */}
          <button
            onClick={() => router.push("/wishlist")}
            className="liquid-glass-pill hidden md:flex relative h-11 w-11 min-h-[44px] min-w-[44px] rounded-full items-center justify-center hover:border-[#C8792C]/65 hover:bg-[rgba(244,217,160,0.14)] transition-all duration-300 active:scale-95 group"
            aria-label="Wishlist"
            title="Wishlist"
          >
            <Heart className={`w-4 h-4 transition-colors ${wishlistCount > 0 ? "text-[#C8792C] fill-[#C8792C]" : "text-[#F7EFE3] group-hover:text-[#F4D9A0]"}`} />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 min-w-[20px] rounded-full bg-[#C8792C] text-[#23170D] text-[10px] font-bold flex items-center justify-center px-1 shadow-sm">
                {wishlistCount > 9 ? "9+" : wishlistCount}
              </span>
            )}
          </button>

          {/* CART */}
          <button
            onClick={() => router.push("/cart")}
            className="liquid-glass-pill relative h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center hover:border-[#C8792C]/65 hover:bg-[rgba(244,217,160,0.14)] transition-all duration-300 active:scale-95 group"
            aria-label="Cart"
          >
            <img src="/trolley.png" alt="" aria-hidden="true" className="w-5 h-5 brightness-0 invert opacity-85 group-hover:opacity-100 transition-opacity" />
            {productCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 min-w-[20px] rounded-full bg-[#C8792C] text-[#23170D] text-xs font-bold flex items-center justify-center px-1">
                {productCount > 9 ? '9+' : productCount}
              </span>
            )}
          </button>

          {/* MOBILE MENU TOGGLE */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="liquid-glass-pill md:hidden h-11 w-11 min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center hover:border-[#C8792C]/65 hover:bg-[rgba(244,217,160,0.14)] transition-all duration-300 active:scale-95"
            aria-label="Menu"
            aria-expanded={mobileMenuOpen}
          >
            <div className="w-4 h-4 flex flex-col items-center justify-center gap-1">
              <span className={`block w-4 h-0.5 bg-[#F4D9A0] rounded-full transition-all duration-300 ${mobileMenuOpen ? 'rotate-45 translate-y-1.5' : ''}`}></span>
              <span className={`block w-4 h-0.5 bg-[#F4D9A0] rounded-full transition-all duration-300 ${mobileMenuOpen ? 'opacity-0' : 'opacity-100'}`}></span>
              <span className={`block w-4 h-0.5 bg-[#F4D9A0] rounded-full transition-all duration-300 ${mobileMenuOpen ? '-rotate-45 -translate-y-1.5' : ''}`}></span>
            </div>
          </button>
        </div>
      </nav>

      {/* MOBILE SEARCH */}
      {searchOpen && (
        <div className="md:hidden px-4 pb-5 animate-in slide-in-from-top duration-300">
          <form onSubmit={handleSubmit} className="relative" role="search">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              aria-label="Search products"
              className="liquid-glass-pill w-full min-h-[44px] pl-11 pr-4 py-3 rounded-full text-sm text-[#F7EFE3] placeholder:text-[#F4D9A0]/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8792C] transition-all"
              autoFocus
            />
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-85 pointer-events-none">
              <img src="/search.png" alt="" aria-hidden="true" className="w-full h-full object-contain brightness-0 invert" />
            </div>
          </form>
        </div>
      )}

      {/* MOBILE MENU */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[rgba(244,217,160,0.22)] bg-[rgba(59,44,30,0.92)] backdrop-blur-[16px] animate-in slide-in-from-top duration-300">
          <div className="px-4 py-4 space-y-2">
            <Link 
              href="/products" 
              className={`flex items-center gap-3 min-h-[44px] px-4 py-3 rounded-[16px] transition-all duration-300 ${
                pathname === "/products" 
                  ? "bg-[#C8792C] text-[#23170D] font-semibold" 
                  : "text-[#F7EFE3]/90 hover:text-[#F4D9A0] hover:bg-[rgba(244,217,160,0.1)]"
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <span className="text-sm">All Products</span>
            </Link>

            <Link 
              href="/wishlist" 
              className={`flex items-center justify-between min-h-[44px] px-4 py-3 rounded-[16px] transition-all duration-300 ${
                pathname === "/wishlist" 
                  ? "bg-[#C8792C] text-[#23170D] font-semibold" 
                  : "text-[#F7EFE3]/90 hover:text-[#F4D9A0] hover:bg-[rgba(244,217,160,0.1)]"
              }`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <div className="flex items-center gap-3">
                <Heart className="w-4 h-4 text-[#C8792C]" />
                <span className="text-sm">Wishlist</span>
              </div>
              {wishlistCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#C8792C] text-[#23170D]">
                  {wishlistCount}
                </span>
              )}
            </Link>
            
            {!isLoggedIn && (
              <Link 
                href="/login" 
                className="flex items-center gap-3 min-h-[44px] px-4 py-3 rounded-[16px] text-[#F7EFE3]/90 hover:text-[#F4D9A0] hover:bg-[rgba(244,217,160,0.1)] transition-all duration-300"
                onClick={() => setMobileMenuOpen(false)}
              >
                <img src="/user.png" alt="" aria-hidden="true" className="w-4 h-4 brightness-0 invert" />
                <span className="text-sm">Login</span>
              </Link>
            )}
            
            {isLoggedIn && (
              <>
                <Link 
                  href="/profile" 
                  className="flex items-center gap-3 min-h-[44px] px-4 py-3 rounded-[16px] text-[#F7EFE3]/90 hover:text-[#F4D9A0] hover:bg-[rgba(244,217,160,0.1)] transition-all duration-300"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <img src="/user.png" alt="" aria-hidden="true" className="w-4 h-4 brightness-0 invert" />
                  <span className="text-sm">Profile</span>
                </Link>
                <button 
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-3 w-full min-h-[44px] text-left px-4 py-3 rounded-[16px] text-[#F7EFE3]/90 hover:text-[#F4D9A0] hover:bg-[rgba(244,217,160,0.1)] transition-all duration-300"
                >
                  <img src="/logout.png" alt="" aria-hidden="true" className="w-4 h-4 brightness-0 invert" />
                  <span className="text-sm">Logout</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
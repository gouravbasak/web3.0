"use client";

import { useEffect, useState, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { getApiBaseUrl } from "@/lib/apiBase";
import Link from "next/link";
import AddToCartButton from "@/components/AddToCartButton";
import { useWishlist } from "@/app/context/WishlistContext";
import {
  Search,
  Grid3X3,
  LayoutGrid,
  List,
  Sparkles,
  X,
  RotateCcw,
  ShoppingBag,
  ArrowUpDown,
  Filter,
  Star,
  Heart,
  BadgeCheck,
  Zap,
  ShieldCheck,
  Truck,
  Scale,
  ArrowRight,
  SlidersHorizontal,
  Check
} from "lucide-react";

type Variant = {
  name: string;
  values: string[];
};

type VariantPricing = {
  combination: string[];
  price: number;
  stock: number;
  sku: string;
};

type Product = {
  _id: string;
  title: string;
  description: string;
  price: number;
  mrp?: number;
  actualCost?: number;
  brand: string;
  category: string;
  images?: string[];
  stock?: number;
  soldCount?: number;
  averageRating?: number;
  reviewCount?: number;
  variants?: Variant[];
  variantPricing?: VariantPricing[];
  createdAt?: string;
};

/* ================= CATEGORY METADATA ================= */
const CATEGORY_ICONS: Record<string, string> = {
  All: "⚡",
  Powerbank: "🔋",
  Cricket: "🏏",
  Football: "⚽",
  Badminton: "🏸",
  Footwear: "👟",
  Fitness: "🏋️",
  Tennis: "🎾",
};

function EnterpriseProductListContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const queryParam = searchParams.get("q") || searchParams.get("search") || "";
  const sortParam = searchParams.get("sort") || "featured";
  const categoryParam = searchParams.get("category") || "All";

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter & Layout States
  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [selectedCategory, setSelectedCategory] = useState(categoryParam);
  const [selectedBrand, setSelectedBrand] = useState("All");
  const [sortBy, setSortBy] = useState(sortParam);
  const [pricePreset, setPricePreset] = useState<string>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [viewMode, setViewMode] = useState<"grid4" | "grid3" | "list">("grid4");

  // Enterprise Interactive States
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [hoveredProductImage, setHoveredProductImage] = useState<Record<string, number>>({});

  const API = getApiBaseUrl();

  const [ads, setAds] = useState<Product[]>([]);
  const [activeAdIndex, setActiveAdIndex] = useState(0);
  const [loadingAds, setLoadingAds] = useState(true);
  const [hasAdminSelectedAds, setHasAdminSelectedAds] = useState(false);

  /* ---------------- FETCH AD PRODUCTS FOR HERO CAROUSEL ---------------- */
  useEffect(() => {
    async function fetchAds() {
      try {
        let res = await fetch(`${API}/api/products/featured`, { credentials: "include",  cache: "no-store"  });
        if (!res.ok) {
          res = await fetch(`${API}/api/products?isFeatured=true`, { credentials: "include",  cache: "no-store"  });
        }

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            const featuredList = data.filter((p: any) => p.isFeatured);
            if (featuredList.length > 0) {
              setAds(featuredList);
              setHasAdminSelectedAds(true);
              return;
            }
          }
        }

        // Fallback if no admin ads: Top selling product
        setHasAdminSelectedAds(false);
        const topSellingRes = await fetch(`${API}/api/products/best-sellers`, { credentials: "include",  cache: "no-store"  });
        if (topSellingRes.ok) {
          const bestSellers = await topSellingRes.json();
          if (Array.isArray(bestSellers) && bestSellers.length > 0) {
            setAds([bestSellers[0]]);
            return;
          }
        }

        const fallbackRes = await fetch(`${API}/api/products`, { credentials: "include",  cache: "no-store"  });
        if (fallbackRes.ok) {
          const fallbackData = await fallbackRes.json();
          if (Array.isArray(fallbackData) && fallbackData.length > 0) {
            setAds([fallbackData[0]]);
          }
        }
      } catch (err) {
        console.error("Failed to load ad products on products page:", err);
      } finally {
        setLoadingAds(false);
      }
    }
    fetchAds();
  }, [API]);

  // Auto slideshow for Ads
  useEffect(() => {
    if (ads.length <= 1) return;

    const timer = setInterval(() => {
      setActiveAdIndex((prev) => (prev + 1) % ads.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [ads.length]);


  /* ---------------- FETCH PRODUCTS ---------------- */
  useEffect(() => {
    async function load() {
      setLoading(true);

      const params = new URLSearchParams();
      if (queryParam) params.append("search", queryParam);
      if (sortParam) params.append("sort", sortParam);

      const url = `${API}/api/products${
        params.toString() ? `?${params.toString()}` : ""
      }`;

      try {
        const res = await fetch(url);
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [queryParam, sortParam, API]);

  useEffect(() => {
    setSearchQuery(queryParam);
  }, [queryParam]);

  /* ---------------- DYNAMIC BRANDS & CATEGORIES ---------------- */
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ["All", ...Array.from(set)];
  }, [products]);

  const brands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return ["All", ...Array.from(set)];
  }, [products]);

  /* ---------------- DYNAMIC FILTERING & SORTING ---------------- */
  const filteredProducts = useMemo(() => {
    let list = [...products];

    // 1. Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }

    // 2. Category
    if (selectedCategory && selectedCategory !== "All") {
      list = list.filter(
        (p) => p.category?.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // 3. Brand
    if (selectedBrand && selectedBrand !== "All") {
      list = list.filter(
        (p) => p.brand?.toLowerCase() === selectedBrand.toLowerCase()
      );
    }

    // 4. In Stock Filter
    if (inStockOnly) {
      list = list.filter((p) => typeof p.stock === "number" && p.stock > 0);
    }

    // 5. Price Preset
    if (pricePreset === "under2000") {
      list = list.filter((p) => p.price < 2000);
    } else if (pricePreset === "2000-4000") {
      list = list.filter((p) => p.price >= 2000 && p.price <= 4000);
    } else if (pricePreset === "above4000") {
      list = list.filter((p) => p.price > 4000);
    }

    // 6. Sorting
    if (sortBy === "price_asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === "popular") {
      list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    } else if (sortBy === "rating") {
      list.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
    } else if (sortBy === "newest") {
      list.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
    }

    return list;
  }, [products, searchQuery, selectedCategory, selectedBrand, pricePreset, inStockOnly, sortBy]);

  // Compare Toggle
  const toggleCompare = (product: Product) => {
    if (compareItems.some((item) => item._id === product._id)) {
      setCompareItems((prev) => prev.filter((item) => item._id !== product._id));
    } else {
      if (compareItems.length >= 3) {
        alert("You can compare up to 3 products at a time.");
        return;
      }
      setCompareItems((prev) => [...prev, product]);
    }
  };

  // Reset All Filters
  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedBrand("All");
    setSortBy("featured");
    setPricePreset("all");
    setInStockOnly(false);
    router.push("/products");
  };

  // Featured Spotlight Product (Top rating or most sold)
  const spotlightProduct = useMemo(() => {
    if (products.length === 0) return null;
    return [...products].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))[0];
  }, [products]);

  return (
    <main className="min-h-screen bg-legacy-gray-50 dark:bg-legacy-zinc-950 text-legacy-gray-900 dark:text-legacy-zinc-100 transition-colors pb-24">
      {/* ================= APPLE/SAMSUNG ENTERPRISE HERO ================= */}
      <section className="relative overflow-hidden bg-legacy-slate-50 dark:bg-legacy-night text-legacy-slate-900 dark:text-legacy-white pt-12 pb-16 px-4 sm:px-6 lg:px-12 border-b border-legacy-slate-200/80 dark:border-legacy-emerald-950/40 transition-colors duration-300">
        {/* Glowing Background Orbs */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-legacy-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-legacy-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* HERO LEFT TEXT & SEARCH */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-legacy-white dark:bg-legacy-white/10 border border-legacy-slate-200 dark:border-legacy-white/15 text-legacy-emerald-700 dark:text-legacy-emerald-300 text-xs font-semibold uppercase tracking-widest shadow-sm backdrop-blur-xl">
                <Sparkles className="h-3.5 w-3.5 text-legacy-emerald-600 dark:text-legacy-emerald-400" />
                Official Electronics Catalog
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-legacy-slate-900 dark:text-legacy-white leading-tight">
                Pro Power Banks & <br />
                <span className="bg-gradient-to-r from-legacy-emerald-600 via-legacy-teal-500 to-legacy-slate-900 dark:from-legacy-emerald-400 dark:via-legacy-teal-300 dark:to-legacy-white bg-clip-text text-transparent">
                  Fast Charging Tech
                </span>
              </h1>

              <p className="text-legacy-slate-600 dark:text-legacy-gray-300 text-sm sm:text-base max-w-lg leading-relaxed">
                Browse factory-certified MagSafe power banks, 240W fast chargers, pro audio earphones, and durable accessories with official brand warranty.
              </p>


              {/* SEARCH BAR */}
              <div className="relative max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-legacy-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, brands, models..."
                  className="w-full pl-11 pr-10 py-3.5 rounded-2xl bg-legacy-white dark:bg-legacy-zinc-900/80 border border-legacy-slate-300 dark:border-legacy-white/20 text-legacy-slate-900 dark:text-legacy-white placeholder-legacy-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-legacy-emerald-500 backdrop-blur-xl transition shadow-sm dark:shadow-xl"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-legacy-slate-100 dark:hover:bg-legacy-white/20 text-legacy-slate-400 transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* HERO RIGHT DYNAMIC AD SHOWCASE CAROUSEL */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-md relative group">
                
                {/* Background Shadow Glow */}
                <div className="absolute -inset-2 bg-gradient-to-r from-legacy-emerald-500 to-legacy-teal-500 rounded-3xl blur-2xl opacity-25 group-hover:opacity-40 transition duration-500" />

                {/* Main Editorial Card Container */}
                <div className="relative bg-legacy-white dark:bg-legacy-zinc-900 border border-legacy-slate-200/80 dark:border-legacy-zinc-800/80 rounded-3xl p-6 shadow-xl dark:shadow-2xl overflow-hidden transition-all duration-300 min-h-[440px]">
                  
                  {loadingAds ? (
                    <div className="h-[400px] flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-legacy-emerald-500" />
                    </div>
                  ) : ads.length > 0 ? (
                    (() => {
                      const currentAd = ads[activeAdIndex];
                      const discount = currentAd.mrp && currentAd.mrp > currentAd.price
                        ? Math.round(((currentAd.mrp - currentAd.price) / currentAd.mrp) * 100)
                        : 0;

                      return (
                        <div key={currentAd._id} className="animate-in fade-in duration-500 flex flex-col justify-between h-full">
                          {/* Top Badge & Slide Indicator */}
                          <div className="flex items-center justify-between mb-4">
                            <span className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest rounded-full bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 text-legacy-emerald-700 dark:text-legacy-emerald-300 border border-legacy-emerald-200 dark:border-legacy-emerald-800 flex items-center gap-1.5">
                              <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-legacy-emerald-400 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-legacy-emerald-500" />
                              </span>
                              {hasAdminSelectedAds 
                                ? `★ Featured Ad ${ads.length > 1 ? `(${activeAdIndex + 1}/${ads.length})` : ""}`
                                : "★ Top Selling Product"}
                            </span>
                            <span className="flex items-center gap-1 text-xs font-bold text-legacy-amber-500">
                              <Star className="h-3.5 w-3.5 fill-legacy-amber-400" /> {currentAd.averageRating || "4.9"} ({currentAd.reviewCount || 12}+ Reviews)
                            </span>
                          </div>

                          {/* Image Container with Fixed Bounds & Crisp Object-Contain Fit */}
                          <div className="w-full h-60 rounded-2xl overflow-hidden mb-4 relative bg-legacy-slate-100 dark:bg-legacy-zinc-950 flex items-center justify-center p-3">
                            <img
                              src={currentAd.images?.[0] || "/placeholder.png"}
                              alt={currentAd.title}
                              className="w-full h-full object-contain p-2 transform group-hover:scale-105 transition-transform duration-700 ease-out"
                            />
                            {discount > 0 && (
                              <span className="absolute top-3 left-3 bg-legacy-red-600 text-legacy-white font-black text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider shadow-md">
                                {discount}% OFF
                              </span>
                            )}
                          </div>

                          {/* Editorial Copy */}
                          <div className="space-y-1.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-legacy-emerald-600 dark:text-legacy-emerald-400 block">
                              {currentAd.brand || "IONYX Select"} • {currentAd.category}
                            </span>
                            <h3 className="text-xl font-black text-legacy-slate-900 dark:text-legacy-white leading-tight truncate">
                              {currentAd.title}
                            </h3>
                            <p className="text-xs text-legacy-slate-500 dark:text-legacy-slate-400 line-clamp-2 leading-relaxed h-8">
                              {currentAd.description}
                            </p>
                          </div>

                          {/* Bottom Price & Call To Action */}
                          <div className="mt-4 pt-3 border-t border-legacy-slate-100 dark:border-legacy-zinc-800 flex items-center justify-between">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-legacy-slate-400 block">Special Offer</span>
                              <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-black text-legacy-slate-900 dark:text-legacy-white tracking-tight">₹{currentAd.price?.toLocaleString("en-IN")}</span>
                                {currentAd.mrp && currentAd.mrp > currentAd.price && (
                                  <span className="text-xs text-legacy-slate-400 line-through">₹{currentAd.mrp.toLocaleString("en-IN")}</span>
                                )}
                              </div>
                            </div>

                            <Link
                              href={`/products/${currentAd._id}`}
                              className="inline-flex items-center gap-1 bg-legacy-emerald-600 hover:bg-legacy-emerald-700 text-legacy-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md hover:scale-105"
                            >
                              Shop Now <ArrowRight className="h-4 w-4" />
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
                                    i === activeAdIndex ? "w-6 bg-legacy-emerald-500" : "w-1.5 bg-legacy-slate-300 dark:bg-legacy-zinc-700"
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

      {/* ================= APPLE-STYLE STORE CATEGORY BAR ================= */}
      <section className="sticky top-0 z-30 bg-legacy-white/80 dark:bg-legacy-zinc-950/80 backdrop-blur-xl border-b border-legacy-gray-200/80 dark:border-legacy-zinc-800/80 shadow-sm transition">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 overflow-x-auto py-3.5 scrollbar-none">
            {categories.map((cat) => {
              const icon = CATEGORY_ICONS[cat] || "🏷️";
              const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                    isSelected
                      ? "bg-legacy-zinc-900 dark:bg-legacy-white text-legacy-white dark:text-legacy-zinc-950 shadow-md shadow-legacy-zinc-900/10 scale-105"
                      : "bg-legacy-gray-100 dark:bg-legacy-zinc-900 text-legacy-gray-700 dark:text-legacy-zinc-300 hover:bg-legacy-gray-200 dark:hover:bg-legacy-zinc-800 border border-legacy-gray-200/60 dark:border-legacy-zinc-800"
                  }`}
                >
                  <span className="text-base">{icon}</span>
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= MAIN STORE & FILTER SECTION ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        
        {/* TOP FILTER CONTROLS BAR */}
        <div className="bg-legacy-white dark:bg-legacy-zinc-900/90 border border-legacy-gray-200/80 dark:border-legacy-zinc-800/80 rounded-2xl p-4 shadow-sm mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            {/* LEFT FILTER DROPDOWNS */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
              
              {/* BRAND FILTER */}
              <div className="flex items-center gap-1.5 bg-legacy-gray-100 dark:bg-legacy-zinc-800 px-3 py-2 rounded-xl border border-legacy-gray-200 dark:border-legacy-zinc-700">
                <span className="text-legacy-gray-500 dark:text-legacy-zinc-400">Brand:</span>
                <select
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  className="bg-transparent font-bold text-legacy-gray-900 dark:text-legacy-white focus:outline-none cursor-pointer"
                >
                  {brands.map((b) => (
                    <option key={b} value={b} className="dark:bg-legacy-zinc-900">{b}</option>
                  ))}
                </select>
              </div>

              {/* PRICE FILTER */}
              <div className="flex items-center gap-1.5 bg-legacy-gray-100 dark:bg-legacy-zinc-800 px-3 py-2 rounded-xl border border-legacy-gray-200 dark:border-legacy-zinc-700">
                <span className="text-legacy-gray-500 dark:text-legacy-zinc-400">Price:</span>
                <select
                  value={pricePreset}
                  onChange={(e) => setPricePreset(e.target.value)}
                  className="bg-transparent font-bold text-legacy-gray-900 dark:text-legacy-white focus:outline-none cursor-pointer"
                >
                  <option value="all" className="dark:bg-legacy-zinc-900">All Prices</option>
                  <option value="under2000" className="dark:bg-legacy-zinc-900">Under ₹2,000</option>
                  <option value="2000-4000" className="dark:bg-legacy-zinc-900">₹2,000 - ₹4,000</option>
                  <option value="above4000" className="dark:bg-legacy-zinc-900">Above ₹4,000</option>
                </select>
              </div>

              {/* IN STOCK TOGGLE */}
              <button
                onClick={() => setInStockOnly(!inStockOnly)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition ${
                  inStockOnly
                    ? "bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 border-legacy-emerald-300 dark:border-legacy-emerald-800 text-legacy-emerald-700 dark:text-legacy-emerald-300 font-bold"
                    : "bg-legacy-gray-100 dark:bg-legacy-zinc-800 border-legacy-gray-200 dark:border-legacy-zinc-700 text-legacy-gray-700 dark:text-legacy-zinc-300"
                }`}
              >
                <div className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${inStockOnly ? "bg-legacy-emerald-600 border-legacy-emerald-600 text-legacy-white" : "border-legacy-gray-400"}`}>
                  {inStockOnly && <Check className="h-3 w-3 stroke-[3]" />}
                </div>
                In Stock Only
              </button>
            </div>

            {/* RIGHT SORT & VIEW CONTROLS */}
            <div className="flex items-center justify-between md:justify-end gap-3 text-xs">
              
              {/* SORT DROPDOWN */}
              <div className="flex items-center gap-2 bg-legacy-gray-100 dark:bg-legacy-zinc-800 px-3 py-2 rounded-xl border border-legacy-gray-200 dark:border-legacy-zinc-700">
                <ArrowUpDown className="h-3.5 w-3.5 text-legacy-gray-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent font-bold text-legacy-gray-900 dark:text-legacy-white focus:outline-none cursor-pointer"
                >
                  <option value="featured" className="dark:bg-legacy-zinc-900">Featured</option>
                  <option value="price_asc" className="dark:bg-legacy-zinc-900">Price: Low to High</option>
                  <option value="price_desc" className="dark:bg-legacy-zinc-900">Price: High to Low</option>
                  <option value="popular" className="dark:bg-legacy-zinc-900">Most Popular 🔥</option>
                  <option value="rating" className="dark:bg-legacy-zinc-900">Top Rated ⭐</option>
                  <option value="newest" className="dark:bg-legacy-zinc-900">Newest Arrivals ⚡</option>
                </select>
              </div>

              {/* VIEW SWITCHER */}
              <div className="flex items-center bg-legacy-gray-100 dark:bg-legacy-zinc-800 p-1 rounded-xl border border-legacy-gray-200 dark:border-legacy-zinc-700">
                <button
                  onClick={() => setViewMode("grid4")}
                  className={`p-1.5 rounded-lg transition ${
                    viewMode === "grid4"
                      ? "bg-legacy-white dark:bg-legacy-zinc-700 text-legacy-emerald-600 dark:text-legacy-white shadow-sm"
                      : "text-legacy-gray-400 hover:text-legacy-gray-900 dark:hover:text-legacy-white"
                  }`}
                  title="4 Column Grid"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("grid3")}
                  className={`p-1.5 rounded-lg transition ${
                    viewMode === "grid3"
                      ? "bg-legacy-white dark:bg-legacy-zinc-700 text-legacy-emerald-600 dark:text-legacy-white shadow-sm"
                      : "text-legacy-gray-400 hover:text-legacy-gray-900 dark:hover:text-legacy-white"
                  }`}
                  title="3 Column Grid"
                >
                  <Grid3X3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-1.5 rounded-lg transition ${
                    viewMode === "list"
                      ? "bg-legacy-white dark:bg-legacy-zinc-700 text-legacy-emerald-600 dark:text-legacy-white shadow-sm"
                      : "text-legacy-gray-400 hover:text-legacy-gray-900 dark:hover:text-legacy-white"
                  }`}
                  title="Compact List View"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

            </div>
          </div>

          {/* ACTIVE FILTER PILLS */}
          {(searchQuery || selectedCategory !== "All" || selectedBrand !== "All" || pricePreset !== "all" || inStockOnly) && (
            <div className="flex flex-wrap items-center gap-2 pt-3 mt-3 border-t border-legacy-gray-100 dark:border-legacy-zinc-800/80 text-xs">
              <span className="text-legacy-gray-500 font-semibold">Active Filters ({filteredProducts.length} items):</span>
              {searchQuery && (
                <span className="inline-flex items-center gap-1 bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 text-legacy-emerald-700 dark:text-legacy-emerald-300 px-2.5 py-0.5 rounded-full border border-legacy-emerald-200 dark:border-legacy-emerald-800 font-medium">
                  &quot;{searchQuery}&quot; <X className="h-3 w-3 cursor-pointer" onClick={() => setSearchQuery("")} />
                </span>
              )}
              {selectedCategory !== "All" && (
                <span className="inline-flex items-center gap-1 bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 text-legacy-emerald-700 dark:text-legacy-emerald-300 px-2.5 py-0.5 rounded-full border border-legacy-emerald-200 dark:border-legacy-emerald-800 font-medium">
                  {selectedCategory} <X className="h-3 w-3 cursor-pointer" onClick={() => setSelectedCategory("All")} />
                </span>
              )}
              {selectedBrand !== "All" && (
                <span className="inline-flex items-center gap-1 bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 text-legacy-emerald-700 dark:text-legacy-emerald-300 px-2.5 py-0.5 rounded-full border border-legacy-emerald-200 dark:border-legacy-emerald-800 font-medium">
                  Brand: {selectedBrand} <X className="h-3 w-3 cursor-pointer" onClick={() => setSelectedBrand("All")} />
                </span>
              )}
              <button
                onClick={handleResetFilters}
                className="ml-auto text-xs font-bold text-legacy-red-600 dark:text-legacy-red-400 hover:underline flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" /> Clear All
              </button>
            </div>
          )}
        </div>

        {/* ================= PRODUCT DISPLAY GRID ================= */}
        {loading ? (
          /* SKELETON LOADERS */
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="border border-legacy-gray-200 dark:border-legacy-zinc-800 rounded-3xl bg-legacy-white dark:bg-legacy-zinc-900 p-4 space-y-4 animate-pulse">
                <div className="w-full h-56 bg-legacy-gray-200 dark:bg-legacy-zinc-800 rounded-2xl" />
                <div className="h-4 bg-legacy-gray-200 dark:bg-legacy-zinc-800 rounded w-1/3" />
                <div className="h-5 bg-legacy-gray-200 dark:bg-legacy-zinc-800 rounded w-3/4" />
                <div className="h-6 bg-legacy-gray-200 dark:bg-legacy-zinc-800 rounded w-1/2" />
                <div className="h-10 bg-legacy-gray-200 dark:bg-legacy-zinc-800 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          /* EMPTY STATE */
          <div className="border border-legacy-gray-200 dark:border-legacy-zinc-800/80 rounded-3xl bg-legacy-white dark:bg-legacy-zinc-900 p-12 text-center max-w-lg mx-auto shadow-xl my-12">
            <div className="w-20 h-20 rounded-full bg-legacy-indigo-50 dark:bg-legacy-indigo-950/60 text-legacy-indigo-600 dark:text-legacy-indigo-400 flex items-center justify-center mx-auto mb-4 border border-legacy-indigo-100 dark:border-legacy-indigo-900">
              <ShoppingBag className="h-10 w-10" />
            </div>
            <h3 className="text-2xl font-bold text-legacy-gray-900 dark:text-legacy-white mb-2">No Products Found</h3>
            <p className="text-sm text-legacy-gray-500 dark:text-legacy-zinc-400 mb-6 leading-relaxed">
              We couldn&apos;t find any items matching your selected filters or search terms. Try clearing active filters to see all available products.
            </p>
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 bg-legacy-zinc-900 dark:bg-legacy-white text-legacy-white dark:text-legacy-zinc-950 text-sm font-bold px-6 py-3 rounded-2xl transition shadow-lg hover:scale-105"
            >
              <RotateCcw className="h-4 w-4" /> Reset All Filters
            </button>
          </div>
        ) : viewMode === "list" ? (
          /* COMPACT LIST VIEW */
          <div className="space-y-4">
            {filteredProducts.map((p) => {
              const outOfStock = typeof p.stock === "number" && p.stock <= 0;
              const isComparing = compareItems.some((item) => item._id === p._id);
              return (
                <div
                  key={p._id}
                  className="group bg-legacy-white dark:bg-legacy-zinc-900 border border-legacy-gray-200/80 dark:border-legacy-zinc-800/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-6 shadow-sm hover:shadow-xl transition duration-300"
                >
                  <Link href={`/products/${p._id}`} className="w-full sm:w-48 h-44 shrink-0 rounded-xl overflow-hidden bg-legacy-gray-100 dark:bg-legacy-zinc-800/50">
                    <img
                      src={p.images?.[0] || "/placeholder.png"}
                      alt={p.title}
                      className="w-full h-full object-contain p-2 group-hover:scale-105 transition duration-500"
                    />
                  </Link>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-legacy-indigo-600 dark:text-legacy-indigo-400">
                        {p.brand} • {p.category}
                      </span>
                      {Boolean(p.averageRating && p.averageRating > 0) && (
                        <div className="flex items-center gap-1 text-xs font-bold text-legacy-amber-500">
                          <Star className="h-3.5 w-3.5 fill-legacy-amber-400" />
                          <span>{p.averageRating?.toFixed(1)}</span>
                        </div>
                      )}
                    </div>

                    <Link href={`/products/${p._id}`}>
                      <h3 className="text-lg font-bold text-legacy-gray-900 dark:text-legacy-white group-hover:text-legacy-indigo-600 transition">
                        {p.title}
                      </h3>
                    </Link>

                    <p className="text-xs text-legacy-gray-600 dark:text-legacy-zinc-400 line-clamp-2">
                      {p.description}
                    </p>

                    {/* VARIANTS BADGES */}
                    {p.variants && p.variants.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[10px] text-legacy-gray-400 uppercase font-semibold">Options:</span>
                        {p.variants[0].values.slice(0, 4).map((val) => (
                          <span key={val} className="text-[10px] bg-legacy-gray-100 dark:bg-legacy-zinc-800 text-legacy-gray-700 dark:text-legacy-zinc-300 px-2 py-0.5 rounded font-mono">
                            {val}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="w-full sm:w-48 shrink-0 flex flex-col items-end gap-3 pt-4 sm:pt-0 border-t sm:border-t-0 border-legacy-gray-100 dark:border-legacy-zinc-800">
                    <div className="text-right">
                      <div className="text-2xl font-black text-legacy-gray-900 dark:text-legacy-white">
                        ₹{p.price?.toLocaleString("en-IN")}
                      </div>
                      {p.mrp && p.mrp > p.price && (
                        <div className="text-xs text-legacy-gray-400 line-through">
                          ₹{p.mrp.toLocaleString("en-IN")} (Save ₹{(p.mrp - p.price).toLocaleString("en-IN")})
                        </div>
                      )}
                    </div>

                    <div className="w-full flex items-center gap-2">
                      <button
                        onClick={() => toggleCompare(p)}
                        className={`p-2.5 rounded-xl border text-xs font-semibold transition ${
                          isComparing
                            ? "bg-legacy-indigo-600 text-legacy-white border-legacy-indigo-600"
                            : "bg-legacy-gray-100 dark:bg-legacy-zinc-800 text-legacy-gray-700 dark:text-legacy-zinc-300 border-legacy-gray-200 dark:border-legacy-zinc-700 hover:bg-legacy-gray-200"
                        }`}
                        title="Compare product"
                      >
                        <Scale className="h-4 w-4" />
                      </button>

                      <AddToCartButton
                        productId={p._id}
                        title={p.title}
                        price={p.price}
                        image={p.images?.[0]}
                        stock={p.stock}
                        quantity={1}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* GRID VIEW (3 or 4 COLUMNS) */
          <div
            className={`grid gap-6 grid-cols-1 sm:grid-cols-2 ${
              viewMode === "grid4"
                ? "md:grid-cols-3 lg:grid-cols-4"
                : "md:grid-cols-3"
            }`}
          >
            {filteredProducts.map((p) => {
              const isWishlisted = isInWishlist(p._id);
              const isComparing = compareItems.some((item) => item._id === p._id);
              const discountPercent =
                p.mrp && p.mrp > p.price
                  ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
                  : null;

              return (
                <div
                  key={p._id}
                  className="group relative bg-legacy-white dark:bg-legacy-zinc-900 border border-legacy-gray-200/80 dark:border-legacy-zinc-800/80 rounded-3xl p-4 flex flex-col justify-between shadow-sm hover:shadow-2xl transition-all duration-500 hover:-translate-y-1 overflow-hidden"
                >
                  <div>
                    {/* IMAGE CONTAINER WITH HOVER ANIMATION */}
                    <div className="relative w-full h-64 rounded-2xl overflow-hidden bg-legacy-gray-100 dark:bg-legacy-zinc-800/40 mb-3">
                      <Link href={`/products/${p._id}`}>
                        <img
                          src={p.images?.[0] || "/placeholder.png"}
                          alt={p.title}
                          className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-500 ease-out"
                        />
                      </Link>

                      {/* BADGES OVERLAY */}
                      <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10 pointer-events-none">
                        {discountPercent && (
                          <span className="px-2.5 py-0.5 text-[10px] font-black tracking-wider uppercase rounded-lg bg-legacy-red-600 text-legacy-white shadow-md">
                            {discountPercent}% OFF
                          </span>
                        )}
                        {p.soldCount && p.soldCount > 10 && (
                          <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-wider rounded-lg bg-legacy-amber-500/90 text-legacy-white flex items-center gap-1 backdrop-blur-md shadow-md">
                            <BadgeCheck className="h-3 w-3" /> Best Seller
                          </span>
                        )}
                      </div>

                      {/* QUICK ACTION BUTTONS */}
                      <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
                        {/* WISHLIST BUTTON */}
                        <button
                          onClick={() => toggleWishlist(p._id, p.title)}
                          className="p-2 rounded-full bg-legacy-white/80 dark:bg-legacy-zinc-900/80 backdrop-blur-md border border-legacy-gray-200/50 dark:border-legacy-zinc-700/50 text-legacy-gray-700 dark:text-legacy-zinc-300 hover:text-legacy-red-500 transition shadow-md"
                          aria-label="Wishlist"
                        >
                          <Heart
                            className={`h-4 w-4 transition-colors ${
                              isWishlisted ? "fill-legacy-red-500 text-legacy-red-500" : ""
                            }`}
                          />
                        </button>

                        {/* COMPARE BUTTON */}
                        <button
                          onClick={() => toggleCompare(p)}
                          className={`p-2 rounded-full backdrop-blur-md border text-xs font-semibold transition shadow-md ${
                            isComparing
                              ? "bg-legacy-indigo-600 text-legacy-white border-legacy-indigo-600"
                              : "bg-legacy-white/80 dark:bg-legacy-zinc-900/80 border-legacy-gray-200/50 dark:border-legacy-zinc-700/50 text-legacy-gray-700 dark:text-legacy-zinc-300 hover:text-legacy-indigo-600"
                          }`}
                          title="Add to comparison"
                        >
                          <Scale className="h-4 w-4" />
                        </button>
                      </div>

                      {/* OUT OF STOCK OVERLAY */}
                      {p.stock !== undefined && p.stock <= 0 && (
                        <div className="absolute inset-0 bg-legacy-black/60 backdrop-blur-[2px] flex items-center justify-center pointer-events-none">
                          <span className="px-3.5 py-1.5 bg-legacy-red-600 text-legacy-white text-xs font-black uppercase tracking-widest rounded-full shadow-xl">
                            Out of Stock
                          </span>
                        </div>
                      )}
                    </div>

                    {/* BRAND & CATEGORY */}
                    <div className="flex items-center justify-between text-xs text-legacy-gray-500 dark:text-legacy-zinc-400 mb-1">
                      <span className="font-bold uppercase tracking-wider text-legacy-indigo-600 dark:text-legacy-indigo-400">
                        {p.brand || "Brand"}
                      </span>
                      <span className="capitalize">{p.category || "Gear"}</span>
                    </div>

                    {/* TITLE */}
                    <Link href={`/products/${p._id}`}>
                      <h3 className="font-bold text-legacy-gray-900 dark:text-legacy-white text-base line-clamp-1 group-hover:text-legacy-indigo-600 dark:group-hover:text-legacy-indigo-400 transition mb-1">
                        {p.title}
                      </h3>
                    </Link>

                    {/* RATING */}
                    {p.averageRating && p.averageRating > 0 ? (
                      <div className="flex items-center gap-1.5 mb-2 text-xs font-bold text-legacy-amber-500">
                        <div className="flex items-center">
                          <Star className="h-3.5 w-3.5 fill-legacy-amber-400 text-legacy-amber-400" />
                          <span className="ml-1 text-legacy-gray-900 dark:text-legacy-zinc-200">
                            {p.averageRating.toFixed(1)}
                          </span>
                        </div>
                        {p.reviewCount && (
                          <span className="text-legacy-gray-400 font-normal">
                            ({p.reviewCount} reviews)
                          </span>
                        )}
                      </div>
                    ) : null}

                    {/* DESCRIPTION */}
                    <p className="text-xs text-legacy-gray-600 dark:text-legacy-zinc-400 line-clamp-2 mb-3 min-h-[2rem]">
                      {p.description}
                    </p>
                  </div>

                  {/* BOTTOM PRICE & BUY ACTION */}
                  <div className="pt-3 border-t border-legacy-gray-100 dark:border-legacy-zinc-800">
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-2xl font-black text-legacy-gray-900 dark:text-legacy-white">
                        ₹{p.price?.toLocaleString("en-IN")}
                      </span>
                      {p.mrp && p.mrp > p.price && (
                        <span className="text-xs text-legacy-gray-400 line-through">
                          ₹{p.mrp.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <AddToCartButton
                      productId={p._id}
                      title={p.title}
                      price={p.price}
                      image={p.images?.[0]}
                      stock={p.stock}
                      quantity={1}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ================= APPLE/SAMSUNG DYNAMIC FLOATING COMPARE DOCK ================= */}
      {compareItems.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-legacy-zinc-900/90 dark:bg-legacy-white/90 backdrop-blur-2xl text-legacy-white dark:text-legacy-zinc-950 px-6 py-3.5 rounded-full shadow-2xl border border-legacy-white/20 dark:border-legacy-zinc-800 flex items-center gap-6 animate-in slide-in-from-bottom duration-300">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-legacy-emerald-400 dark:text-legacy-emerald-600" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Comparing ({compareItems.length}/3)
            </span>
          </div>

          <div className="flex items-center gap-2">
            {compareItems.map((item) => (
              <div key={item._id} className="relative w-8 h-8 rounded-full overflow-hidden border border-legacy-white/30">
                <img src={item.images?.[0] || "/placeholder.png"} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => toggleCompare(item)}
                  className="absolute inset-0 bg-legacy-black/60 flex items-center justify-center text-legacy-white opacity-0 hover:opacity-100 transition"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={() => setShowCompareModal(true)}
            className="bg-legacy-emerald-600 text-legacy-white hover:bg-legacy-emerald-700 text-xs font-extrabold px-4 py-2 rounded-full transition shadow-md"
          >
            Compare Now
          </button>

          <button
            onClick={() => setCompareItems([])}
            className="text-xs text-legacy-gray-400 hover:text-legacy-white dark:hover:text-legacy-zinc-950 transition"
          >
            Clear
          </button>
        </div>
      )}

      {/* ================= PRODUCT COMPARISON MODAL ================= */}
      {showCompareModal && (
        <div className="fixed inset-0 z-50 bg-legacy-black/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-legacy-white dark:bg-legacy-zinc-900 border border-legacy-gray-200 dark:border-legacy-zinc-800 rounded-3xl w-full max-w-4xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button
              onClick={() => setShowCompareModal(false)}
              className="absolute top-5 right-5 p-2 rounded-full bg-legacy-gray-100 dark:bg-legacy-zinc-800 text-legacy-gray-700 dark:text-legacy-zinc-300 hover:bg-legacy-gray-200 dark:hover:bg-legacy-zinc-700 transition"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <Scale className="h-6 w-6 text-legacy-emerald-600 dark:text-legacy-emerald-400" />
              <h2 className="text-2xl font-black text-legacy-gray-900 dark:text-legacy-white">
                Product Comparison
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-legacy-gray-200 dark:divide-legacy-zinc-800">
              {compareItems.map((item) => (
                <div key={item._id} className="pt-4 sm:pt-0 sm:px-4 space-y-4">
                  <div className="w-full h-44 rounded-2xl overflow-hidden bg-legacy-gray-100 dark:bg-legacy-zinc-800">
                    <img src={item.images?.[0] || "/placeholder.png"} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-legacy-emerald-600 dark:text-legacy-emerald-400 uppercase">{item.brand}</span>
                    <h3 className="font-bold text-base text-legacy-gray-900 dark:text-legacy-white">{item.title}</h3>
                  </div>
                  <div className="text-xl font-black text-legacy-gray-900 dark:text-legacy-white">
                    ₹{item.price?.toLocaleString("en-IN")}
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-legacy-gray-100 dark:border-legacy-zinc-800">
                      <span className="text-legacy-gray-500">Category:</span>
                      <span className="font-semibold text-legacy-gray-900 dark:text-legacy-white">{item.category}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-legacy-gray-100 dark:border-legacy-zinc-800">
                      <span className="text-legacy-gray-500">Rating:</span>
                      <span className="font-semibold text-legacy-amber-500">⭐ {item.averageRating || "N/A"}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-legacy-gray-100 dark:border-legacy-zinc-800">
                      <span className="text-legacy-gray-500">Stock Status:</span>
                      <span className="font-semibold text-legacy-emerald-600">{item.stock && item.stock > 0 ? "In Stock" : "Out of Stock"}</span>
                    </div>
                  </div>
                  <AddToCartButton
                    productId={item._id}
                    title={item.title}
                    price={item.price}
                    image={item.images?.[0]}
                    stock={item.stock}
                    quantity={1}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= APPLE/SAMSUNG TRUST FOOTER BANNER ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-8 rounded-3xl bg-legacy-white dark:bg-legacy-zinc-900/90 border border-legacy-gray-200/80 dark:border-legacy-zinc-800/80 shadow-sm">
          
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 text-legacy-emerald-600 dark:text-legacy-emerald-400 border border-legacy-emerald-100 dark:border-legacy-emerald-900">
              <Truck className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-legacy-gray-900 dark:text-legacy-white">Free Express Shipping</h4>
              <p className="text-xs text-legacy-gray-500 dark:text-legacy-zinc-400">On all orders over ₹4,999</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 text-legacy-emerald-600 dark:text-legacy-emerald-400 border border-legacy-emerald-100 dark:border-legacy-emerald-900">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-legacy-gray-900 dark:text-legacy-white">100% Genuine Guarantee</h4>
              <p className="text-xs text-legacy-gray-500 dark:text-legacy-zinc-400">Directly from official brands</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 text-legacy-emerald-600 dark:text-legacy-emerald-400 border border-legacy-emerald-100 dark:border-legacy-emerald-900">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-legacy-gray-900 dark:text-legacy-white">7-Day Replacement</h4>
              <p className="text-xs text-legacy-gray-500 dark:text-legacy-zinc-400">Instant hassle-free exchanges</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-legacy-emerald-50 dark:bg-legacy-emerald-950/60 text-legacy-emerald-600 dark:text-legacy-emerald-400 border border-legacy-emerald-100 dark:border-legacy-emerald-900">
              <BadgeCheck className="h-6 w-6" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-legacy-gray-900 dark:text-legacy-white">Secure Encrypted Checkout</h4>
              <p className="text-xs text-legacy-gray-500 dark:text-legacy-zinc-400">Razorpay 256-bit SSL Security</p>
            </div>
          </div>

        </div>
      </section>
    </main>
  );
}

export default function EnterpriseProductList() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-legacy-gray-50 dark:bg-legacy-zinc-950 p-12 text-center text-sm text-legacy-gray-500">Loading catalog...</div>}>
      <EnterpriseProductListContent />
    </Suspense>
  );
}

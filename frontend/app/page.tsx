import dynamic from "next/dynamic";
import Landing from "@/components/Landing";
import ScrollProgressHairline from "@/components/motion/ScrollProgressHairline";
import { getApiBaseUrl } from "@/lib/apiBase";

// Code-split below-the-fold sections (defers GSAP + ScrollTrigger out of initial hero bundle)
const EditorialRibbon = dynamic(() => import("@/components/EditorialRibbon"));
const ExplodedShowcase = dynamic(() => import("@/components/ExplodedShowcase"));
const RecentlyAdded = dynamic(() => import("@/components/RecentlyAdded"));
const BestSellers = dynamic(() => import("@/components/bestSellers"));

const API = getApiBaseUrl();

// ISR: cache homepage product data for 60s instead of hitting Render+MongoDB on every single request
async function getAds() {
  try {
    let res = await fetch(`${API}/api/products/featured`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      res = await fetch(`${API}/api/products?isFeatured=true`, {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(4000),
      });
    }
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        const featuredList = data.filter((p: any) => p.isFeatured);
        if (featuredList.length > 0) return { ads: featuredList, hasAdminSelected: true };
      }
    }
    
    const topSellingRes = await fetch(`${API}/api/products/best-sellers`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (topSellingRes.ok) {
      const bestSellers = await topSellingRes.json();
      if (Array.isArray(bestSellers) && bestSellers.length > 0) return { ads: [bestSellers[0]], hasAdminSelected: false };
    }

    const fallbackRes = await fetch(`${API}/api/products`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (fallbackRes.ok) {
      const fallbackData = await fallbackRes.json();
      if (Array.isArray(fallbackData) && fallbackData.length > 0) return { ads: [fallbackData[0]], hasAdminSelected: false };
    }
  } catch (err) {
    console.error("SSR fetch ads failed", err);
  }
  return { ads: [], hasAdminSelected: false };
}

export default async function HomePage() {
  const { ads, hasAdminSelected } = await getAds();

  return (
    <main className="w-full luxury-mocha-bg text-text font-sans overflow-x-clip">
      <ScrollProgressHairline />
      {/* HERO + ASYMMETRIC BENTO COLLECTIONS + TRUST */}
      <Landing initialAds={ads} initialHasAdminSelected={hasAdminSelected} />
      {/* KINETIC EDITORIAL RIBBON */}
      <EditorialRibbon />
      {/* EXPLODED-VIEW ENGINEERING SHOWCASE */}
      <ExplodedShowcase product={ads[0] || null} />
      {/* OTHER SECTIONS */}
      <RecentlyAdded />
      <BestSellers />
    </main>
  );
}

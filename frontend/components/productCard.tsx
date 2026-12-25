"use client";

import { useState } from "react";
import Link from "next/link";
import AddToCartButton from "./AddToCartButton";
import { Badge } from "@/components/ui/badge";
import { BadgeCheck, Heart, Star, Sparkles } from "lucide-react";
import { getValidImageUrl } from "@/lib/getImageUrl";
import { useCurrency } from "@/app/context/CurrencyContext";
import { useWishlist } from "@/app/context/WishlistContext";

export default function ProductCard({ product }: any) {
  const { formatPrice } = useCurrency();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const isWishlisted = isInWishlist(product._id);
  const outOfStock = typeof product.stock === "number" && product.stock <= 0;
  const isLowStock = typeof product.stock === "number" && product.stock > 0 && product.stock <= 5;

  const rawImage =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images[0]
      : "";

  const primaryImage = getValidImageUrl(rawImage, product.category);

  const isNewLaunch = (createdAt?: string) => {
    if (!createdAt) return false;
    const created = new Date(createdAt).getTime();
    const now = Date.now();
    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
    return now - created <= SEVEN_DAYS;
  };

  const discountPercent =
    product.mrp && product.price && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : null;

  return (
    <div
      className="
        group relative
        liquid-glass-card
        hover:-translate-y-1.5
        p-4 flex flex-col justify-between
      "
    >
      {/* TOP IMAGE & OVERLAY BADGES */}
      <div className="relative z-10">
        <div className="relative w-full h-60 rounded-xl overflow-hidden bg-surface-glass-tint mb-3">
          <Link href={`/products/${product._id}`} className="block w-full h-full relative overflow-hidden">
            <img
              src={primaryImage}
              alt={product.title}
              loading="lazy"
              decoding="async"
              className={`w-full h-full object-cover transform transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105 ${
                product.images?.[1] ? "group-hover:opacity-0" : ""
              }`}
            />
            {product.images?.[1] && (
              <img
                src={product.images[1]}
                alt={product.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover transform transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] scale-100 opacity-0 group-hover:opacity-100 group-hover:scale-105"
              />
            )}
          </Link>

          {/* BADGES OVERLAY */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 z-10 pointer-events-none">
            {discountPercent && (
              <span className="px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-md bg-badge text-on-accent shadow-sm">
                {discountPercent}% OFF
              </span>
            )}
            {product.soldCount > 10 && (
              <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider rounded-md bg-accent/90 text-on-accent flex items-center gap-1 backdrop-blur-md shadow-sm">
                <BadgeCheck className="h-3 w-3" /> Best Seller
              </span>
            )}
            {isNewLaunch(product.createdAt) && (
              <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider rounded-md bg-accent/90 text-on-accent flex items-center gap-1 backdrop-blur-md shadow-sm">
                <Sparkles className="h-3 w-3" /> New
              </span>
            )}
          </div>

          {/* WISHLIST HEART BUTTON */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product._id, product.title);
            }}
            className="absolute top-2.5 right-2.5 p-2 rounded-full bg-surface/80 backdrop-blur-md border border-border/50 text-text hover:text-error transition shadow-sm z-10"
            aria-label="Add to wishlist"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                isWishlisted ? "fill-accent text-error" : ""
              }`}
            />
          </button>

          {/* STOCK OVERLAY IF OUT OF STOCK */}
          {outOfStock && (
            <div className="absolute inset-0 bg-bg-deep/60 backdrop-blur-[2px] flex items-center justify-center pointer-events-none">
              <span className="px-3 py-1 bg-badge text-on-accent text-xs font-bold uppercase tracking-wider rounded-full shadow-lg">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* BRAND & CATEGORY */}
        <div className="flex items-center justify-between text-xs text-text-muted mb-1">
          <span className="font-semibold uppercase tracking-wider text-accent">
            {product.brand || "Brand"}
          </span>
          <span className="capitalize">{product.category || "General"}</span>
        </div>

        {/* TITLE */}
        <Link href={`/products/${product._id}`} className="group-hover:text-accent transition">
          <h2 className="font-semibold text-heading text-base line-clamp-1 mb-1">
            {product.title}
          </h2>
        </Link>

        {/* RATING */}
        {product.averageRating > 0 && (
          <div className="flex items-center gap-1 mb-2 text-xs text-accent font-medium">
            <div className="flex items-center">
              <Star className="h-3.5 w-3.5 fill-accent text-accent" />
              <span className="ml-1 text-heading font-bold">
                {product.averageRating.toFixed(1)}
              </span>
            </div>
            {product.reviewCount > 0 && (
              <span className="text-text-muted">
                ({product.reviewCount})
              </span>
            )}
          </div>
        )}

        {/* DESCRIPTION */}
        <p className="text-xs text-text line-clamp-2 mb-3 min-h-[2rem]">
          {product.description}
        </p>
      </div>

      {/* BOTTOM PRICE & CART BUTTON */}
      <div className="relative z-10 pt-2 border-t border-border-subtle">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-xl font-extrabold text-heading">
            {formatPrice(product.price)}
          </span>
          {product.mrp && product.mrp > product.price && (
            <span className="text-xs text-text-muted line-through">
              {formatPrice(product.mrp)}
            </span>
          )}
          {isLowStock && (
            <span className="ml-auto text-[10px] font-semibold text-accent bg-accent/15 px-1.5 py-0.5 rounded border border-accent/45">
              Only {product.stock} left
            </span>
          )}
        </div>
        <div className="text-[10px] text-text-muted font-medium mb-2.5">
          (Incl. of all taxes)
        </div>

        <AddToCartButton
          productId={product._id}
          title={product.title}
          price={product.price}
          image={primaryImage}
          stock={product.stock}
          quantity={1}
        />
      </div>
    </div>
  );
}

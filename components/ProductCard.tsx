"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  Eye,
  ChevronLeft,
  ChevronRight,
  Star,
  ShoppingBag,
  Check,
} from "lucide-react";
import { Product, useStore } from "../context/StoreContext";
import { getProductDiscountPercentage, getProductStock } from "../data/products";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const {
    addToCart,
    toggleWishlist,
    isInWishlist,
    showToast,
  } = useStore();

  const [isHovered, setIsHovered] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [loadedIndices, setLoadedIndices] = useState<number[]>([0]);

  const productLink = `/product/${(product as any).slug || product.id}`;
  const comparePrice = product.originalPrice || (product as any).compareAtPrice;

  const rawImages: string[] = [
    product.primaryImage,
    product.hoverImage,
    ...(Array.isArray(product.galleryImages) ? product.galleryImages : []),
    ...(Array.isArray(product.additionalImages) ? product.additionalImages : []),
  ].filter(
    (img): img is string =>
      typeof img === "string" &&
      img.trim().length > 0 &&
      !img.includes("/images/product_") &&
      !img.includes("ZhaevaahHero")
  );

  const images: string[] = Array.from(new Set(rawImages));
  if (images.length === 0 && product.primaryImage) {
    images.push(product.primaryImage);
  }

  // Load requested or hovered gallery slide images on-demand to prevent downloading hidden gallery images
  React.useEffect(() => {
    if (!loadedIndices.includes(currentImageIndex)) {
      setLoadedIndices((prev) => [...prev, currentImageIndex]);
    }
  }, [currentImageIndex, loadedIndices]);

  React.useEffect(() => {
    if (isHovered && images.length > 1 && !loadedIndices.includes(1)) {
      setLoadedIndices((prev) => [...prev, 1]);
    }
  }, [isHovered, images.length, loadedIndices]);

  const wishlisted = isInWishlist(product.id);
  const discountBadge = getProductDiscountPercentage(product);
  const cleanPct = discountBadge.replace(/^-/, "").trim().toUpperCase();
  const formattedDiscountTag = cleanPct.includes("OFF") ? cleanPct : `${cleanPct} OFF`;
  const stockCount = getProductStock(product);

  const handleNextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  // Render 5 stars based on rating
  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center justify-start gap-0.5 text-[#E69C24]">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFull = rating >= star;
          const isHalf = rating >= star - 0.5 && rating < star;
          return (
            <Star
              key={star}
              className={`w-3.5 h-3.5 ${
                isFull
                  ? "fill-[#E69C24] text-[#E69C24]"
                  : isHalf
                  ? "fill-[#E69C24]/50 text-[#E69C24]"
                  : "text-[#E69C24] stroke-[1.5]"
              }`}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="group w-full min-w-0 flex flex-col bg-transparent text-left overflow-hidden relative"
      onMouseEnter={() => {
        setIsHovered(true);
        if (currentImageIndex === 0 && images.length > 1) {
          setCurrentImageIndex(1); // Auto-show next image on hover!
        }
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        setCurrentImageIndex(0); // Return to primary image on mouse leave
      }}
    >
      {/* ── Image & Action Area (Subtle rounded corners) ── */}
      <div className="relative aspect-square w-full bg-[#FAF9F7] rounded-lg overflow-hidden flex items-center justify-center">
        
        {/* Top-Left Rectangular Offer Tag (e.g. 13% OFF) */}
        <div className="absolute top-2.5 left-2.5 z-20 pointer-events-none">
          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#1C1208]/60 backdrop-blur-xs text-white text-[10px] sm:text-[11px] font-semibold tracking-wide leading-tight shadow-xs">
            {formattedDiscountTag}
          </span>
        </div>

        {/* Primary and Hover Images */}
        <Link href={productLink} className="block w-full h-full relative">
          {images.map((imgSrc, idx) => {
            const isVisible =
              idx === currentImageIndex ||
              (isHovered && idx === 1 && currentImageIndex === 1) ||
              (!isHovered && idx === 0 && currentImageIndex === 0);

            const shouldRender = loadedIndices.includes(idx);

            return (
              <div
                key={imgSrc + idx}
                className={`absolute inset-0 transition-all duration-500 ease-out flex items-center justify-center ${
                  isVisible
                    ? "opacity-100 scale-100 z-10"
                    : "opacity-0 scale-95 z-0 pointer-events-none"
                }`}
              >
                <div className="relative w-full h-full">
                  {shouldRender && (
                    <Image
                      src={imgSrc}
                      alt={product.title}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                      quality={85}
                      className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </Link>

        {/* Image Carousel Arrows (< and > on hover, matching Image 4) */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevImage}
              aria-label="Previous image"
              className="absolute left-1.5 sm:left-2 top-1/2 -translate-y-1/2 z-20 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/90 hover:bg-white border border-[#EAE3D5] text-[#1C1208] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2]" />
            </button>
            <button
              type="button"
              onClick={handleNextImage}
              aria-label="Next image"
              className="absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 z-20 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/90 hover:bg-white border border-[#EAE3D5] text-[#1C1208] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2]" />
            </button>
          </>
        )}

        {/* Floating View Details Action on Top-Right Hover */}
        <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300">
          {/* View Product Details (Direct Link - No Modal) */}
          <Link
            href={productLink}
            title="View Product Details"
            className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/90 hover:bg-white border border-[#EAE3D5] text-[#333] hover:text-[#B8933F] flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
            onClick={(e) => e.stopPropagation()}
          >
            <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[1.6]" />
          </Link>
        </div>

        {/* Hover Action Button (Add to Cart / Select Options) sliding up */}
        <div className="absolute bottom-2 left-2 right-2 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 z-20 transform translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <button
            type="button"
            onClick={() => addToCart(product)}
            className="w-full py-1.5 sm:py-2 px-3 bg-[#B8933F] hover:bg-[#9E792B] text-white text-[9.5px] sm:text-[11px] uppercase font-semibold tracking-[0.14em] sm:tracking-[0.16em] rounded-full shadow-none flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
          >
            <ShoppingBag className="w-3 h-3 stroke-[1.8]" />
            <span>ADD TO CART</span>
          </button>
        </div>
      </div>

      {/* ── Product Info Below Image (Transparent Background, Left Aligned) ── */}
      <div className="px-0.5 pt-2.5 pb-1 bg-transparent flex flex-col items-start justify-between flex-1 w-full">
        <div className="w-full">
          {/* Title */}
          <Link href={productLink} className="block w-full">
            <h4 className="text-[12px] sm:text-[13.5px] text-[#1C1208] font-medium leading-snug line-clamp-1 w-full text-left group-hover:text-[#B8933F] transition-colors mb-0.5">
              {product.title}
            </h4>
          </Link>

          {/* Subtle Metal / Category Subtitle */}
          {(product.metal || product.category) && (
            <p className="text-[10.5px] sm:text-[11.5px] text-[#767069] line-clamp-1 text-left mb-1">
              {product.metal || product.category}
            </p>
          )}

          {/* Rating Stars & Stock Row */}
          <div className="mb-1 flex items-center justify-between gap-2 w-full">
            <div className="flex items-center justify-start gap-1 scale-85 origin-left">
              {renderStars((product.reviewsCount ?? 0) > 0 ? product.rating : 0)}
              <span className="text-[11px] text-[#767069] font-medium">
                ({product.reviewsCount ?? 0})
              </span>
            </div>
            <span className="text-[9px] sm:text-[10px] font-medium text-[#2E7D32] flex items-center gap-1 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D32]" />
              {stockCount <= 5 ? `Only ${stockCount} left` : `${stockCount} in stock`}
            </span>
          </div>
        </div>

        {/* Price + Wishlist Heart Row */}
        <div className="flex items-center justify-between gap-2 w-full mt-0.5">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <span className="text-[12px] sm:text-[13.5px] font-semibold text-[#1C1208] tracking-tight">
              {product.price}
            </span>
            {comparePrice && (
              <span className="text-[9.5px] sm:text-[11px] text-[#9E9790] line-through">
                {comparePrice}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className={`p-0.5 transition-transform hover:scale-110 active:scale-95 cursor-pointer shrink-0 ${
              wishlisted ? "text-[#B8933F]" : "text-[#767069] hover:text-[#1C1208]"
            }`}
          >
            <Heart
              className={`w-4 h-4 ${
                wishlisted ? "fill-[#B8933F] stroke-[#B8933F]" : "stroke-[1.5]"
              }`}
            />
          </button>
        </div>

        {/* Mobile-only visible Add to Cart button */}
        <div className="mt-2 w-full sm:hidden">
          <button
            type="button"
            onClick={() => addToCart(product)}
            className="w-full py-1 px-2 bg-[#B8933F] hover:bg-[#9E792B] text-white text-[10px] uppercase tracking-wider font-semibold flex items-center justify-center gap-1 transition-all rounded-full shadow-none active:scale-95 cursor-pointer"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>ADD</span>
          </button>
        </div>
      </div>
    </div>
  );
}


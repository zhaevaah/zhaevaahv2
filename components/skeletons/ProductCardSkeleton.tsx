"use client";

import React from "react";

interface ProductCardSkeletonProps {
  className?: string;
}

export default function ProductCardSkeleton({ className = "" }: ProductCardSkeletonProps) {
  return (
    <div
      className={`w-full min-w-0 flex flex-col bg-transparent text-left overflow-hidden animate-pulse shadow-none ${className}`}
      aria-hidden="true"
    >
      {/* ── Image Area Skeleton ── */}
      <div className="relative aspect-square w-full bg-[#EFEBE3] rounded-lg flex items-center justify-center p-2.5">
        {/* Placeholder Percentage Offer Badge Top-Left */}
        <div className="absolute top-2.5 left-2.5 z-10">
          <div className="w-12 h-4 rounded-[4px] bg-[#E5DFD4] shadow-none" />
        </div>

        {/* Placeholder Floating Actions Top-Right */}
        <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5 sm:gap-2">
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#E5DFD4] shadow-none" />
          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#E5DFD4] shadow-none" />
        </div>

        {/* Center Jewellery Silhouette Icon */}
        <div className="w-14 h-14 sm:w-18 sm:h-18 rounded-full bg-[#E8E2D6]/60 border border-[#E0D8CB]/50" />
      </div>

      {/* ── Product Info Skeleton ── */}
      <div className="px-0.5 pt-2.5 pb-1 bg-transparent flex flex-col items-start w-full">
        {/* Title Line */}
        <div className="h-3 sm:h-3.5 w-4/5 bg-[#E8E2D7] rounded-xs mb-1 skeleton-shimmer" />
        {/* Subtitle Line */}
        <div className="h-2.5 w-1/2 bg-[#E8E2D7] rounded-xs mb-1.5 skeleton-shimmer" />

        {/* Price Row */}
        <div className="flex items-center justify-between w-full mb-1">
          <div className="h-3 sm:h-3.5 w-20 bg-[#E0D7C8] rounded-xs skeleton-shimmer" />
          <div className="w-4 h-4 rounded-full bg-[#E5DFD4]" />
        </div>

        {/* Mobile Button Skeleton */}
        <div className="mt-2 w-full sm:hidden">
          <div className="h-5 w-full bg-[#E8E2D6] rounded-xs skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

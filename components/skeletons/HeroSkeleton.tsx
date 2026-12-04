"use client";

import React from "react";

export default function HeroSkeleton() {
  return (
    <section
      className="relative w-full overflow-hidden h-[75vh] sm:h-[82vh] min-h-[580px] sm:min-h-[640px] max-h-[920px] md:h-auto md:min-h-0 md:max-h-none md:aspect-[21/9] lg:aspect-[2.4/1] -mt-16 md:-mt-[72px] skeleton-shimmer select-none border-b border-[#EAE3D5]/80"
      aria-label="Loading banner..."
    >
      {/* Subtle bottom vignette */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent pointer-events-none" />

      {/* Shimmer Pagination Dots */}
      <div className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
        <div className="w-8 h-2 rounded-full bg-white/60 skeleton-shimmer shadow-xs" />
        <div className="w-2.5 h-2 rounded-full bg-white/30 skeleton-shimmer" />
        <div className="w-2.5 h-2 rounded-full bg-white/30 skeleton-shimmer" />
      </div>
    </section>
  );
}

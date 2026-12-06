"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { Check, Copy, ArrowRight } from "lucide-react";
import { apiGetBanners, getCachedBanners, invalidateApiCache } from "../lib/api";

interface MarqueeItem {
  id: string;
  categoryTag?: string;
  headline: string;
  couponCode?: string;
  linkLabel?: string;
  linkHref: string;
}

const HIGHLIGHT_TOKEN_PATTERN =
  "(₹[\\d,]+|\\d+%(?:\\s*OFF)?|\\b(?:18KT\\/22KT|24KT|18KT|22KT|15-Day|BIS Hallmarked|IGI Certified|Free)\\b)";
const HIGHLIGHT_SPLIT_REGEX = new RegExp(HIGHLIGHT_TOKEN_PATTERN, "gi");
const HIGHLIGHT_MATCH_REGEX = new RegExp(`^${HIGHLIGHT_TOKEN_PATTERN}$`, "i");

function renderHighlightedHeadline(headline: string) {
  const parts = headline.split(HIGHLIGHT_SPLIT_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (HIGHLIGHT_MATCH_REGEX.test(part)) {
      return (
        <span key={idx} className="text-[#E2C275] font-medium">
          {part}
        </span>
      );
    }
    return (
      <span key={idx} className="text-white/90 font-light">
        {part}
      </span>
    );
  });
}

export default function MarqueePromoStrip() {
  const [items, setItems] = useState<MarqueeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadFromBackend = useCallback(async () => {
    try {
      const cached = getCachedBanners("MARQUEE");
      const res = cached || (await apiGetBanners("MARQUEE"));
      if (res?.success && Array.isArray(res.banners)) {
        const mapped: MarqueeItem[] = res.banners
          .filter((b: any) => b && (b.title || b.headline))
          .map((b: any, idx: number) => ({
            id: String(b.id || `marquee-${idx}`),
            categoryTag: b.badge || b.categoryTag || "",
            headline: b.title || b.headline || "",
            couponCode: b.discount || b.couponCode || "",
            linkLabel: b.ctaText || b.linkLabel || "",
            linkHref: b.link || b.linkHref || "/women",
          }));
        setItems(mapped);
      } else {
        setItems([]);
      }
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFromBackend();

    const handleRefresh = () => {
      invalidateApiCache("/banners");
      loadFromBackend();
    };

    window.addEventListener("zhaevaah-home-updated", handleRefresh);
    window.addEventListener("zhaevaah-marquee-updated", handleRefresh);
    return () => {
      window.removeEventListener("zhaevaah-home-updated", handleRefresh);
      window.removeEventListener("zhaevaah-marquee-updated", handleRefresh);
    };
  }, [loadFromBackend]);

  const handleCopy = (code: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2200);
    }
  };

  const renderItem = (item: MarqueeItem, keyPrefix: string) => (
    <div
      key={`${keyPrefix}-${item.id}`}
      className="inline-flex shrink-0 items-center gap-2 sm:gap-2.5 md:gap-3.5 px-3 sm:px-5 md:px-6 py-1.5 sm:py-2 text-[10.5px] sm:text-[11.5px] md:text-xs whitespace-nowrap text-white group/item"
    >
      {/* Lightweight Vector Brand Diamond Separator (Zero Bitmap Overhead) */}
      <span className="flex items-center justify-center select-none flex-shrink-0 text-[#B8933F]" aria-hidden="true">
        <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 fill-current opacity-90">
          <path d="M6 0L7.7 4.3L12 6L7.7 7.7L6 12L4.3 7.7L0 6L4.3 4.3Z" />
        </svg>
      </span>

      {/* Category Tag */}
      {item.categoryTag && (
        <span className="bg-[#B8933F]/12 text-[#D9B764] font-montserrat font-semibold text-[8px] sm:text-[9px] tracking-[0.14em] uppercase px-1.5 sm:px-2 py-[3px] sm:py-1 rounded-[2px] border border-[#B8933F]/30 select-none leading-none">
          {item.categoryTag}
        </span>
      )}

      {/* Main Headline (Mixed White & Primary Gold) */}
      <span className="tracking-[0.025em] leading-none">
        {renderHighlightedHeadline(item.headline)}
      </span>

      {/* Coupon Chip (Clickable Copy) */}
      {item.couponCode && (
        <button
          type="button"
          onClick={(e) => handleCopy(item.couponCode!, e)}
          className="inline-flex items-center gap-1 bg-[#161411] hover:bg-[#1F1B15] text-[#E5C67A] border border-[#B8933F]/45 hover:border-[#B8933F] px-1.5 sm:px-2 py-[3px] sm:py-1 rounded-[2px] text-[9px] sm:text-[10px] font-mono font-semibold tracking-[0.1em] transition-all cursor-pointer active:scale-95 leading-none"
          title={`Click to copy coupon code "${item.couponCode}"`}
        >
          <span>{item.couponCode}</span>
          {copiedCode === item.couponCode ? (
            <span className="inline-flex items-center text-[7.5px] sm:text-[8.5px] font-bold text-emerald-400 ml-0.5">
              <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.5]" />
              <span className="hidden sm:inline ml-0.5">COPIED</span>
            </span>
          ) : (
            <Copy className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#B8933F] stroke-[2] ml-0.5" />
          )}
        </button>
      )}

      {/* Action Link */}
      {item.linkLabel && (
        <Link
          href={item.linkHref}
          className="inline-flex items-center gap-0.5 font-medium text-[#B8933F] hover:text-white underline underline-offset-2 decoration-[#B8933F]/45 hover:decoration-white/70 transition-colors ml-0.5 text-[10px] sm:text-[11px] md:text-xs tracking-[0.04em] leading-none"
        >
          <span>{item.linkLabel}</span>
          <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2] transition-transform group-hover/item:translate-x-0.5" />
        </Link>
      )}
    </div>
  );

  // Ensure enough items per track without inflating mobile GPU texture size
  const trackHalf = useMemo(() => {
    if (items.length === 0) return [];
    const repeatCount = items.length < 4 ? Math.ceil(4 / items.length) : 1;
    return Array.from({ length: repeatCount }, () => items).flat();
  }, [items]);

  if (isLoading) {
    return (
      <div
        className="relative w-full bg-[#0B0A09] border-y border-[#B8933F]/30 overflow-hidden select-none py-0.5 sm:py-1 h-[32px] sm:h-[40px] flex items-center"
        aria-hidden="true"
      >
        <div className="w-full max-w-[1360px] mx-auto px-4 flex items-center justify-around gap-6 opacity-35 animate-pulse">
          <div className="h-2.5 w-48 bg-[#B8933F]/30 rounded-xs" />
          <div className="hidden sm:block h-2.5 w-56 bg-white/20 rounded-xs" />
          <div className="hidden md:block h-2.5 w-44 bg-[#B8933F]/30 rounded-xs" />
        </div>
      </div>
    );
  }

  if (trackHalf.length === 0) {
    return null;
  }

  const durationSeconds = Math.max(46, trackHalf.length * 9);

  return (
    <div
      className="relative w-full bg-[#0B0A09] border-y border-[#B8933F]/30 overflow-hidden select-none py-0.5 sm:py-1 marquee-wrapper"
      aria-label="Promotional announcements and coupons"
    >
      {/* Left Gradient Mask for smooth entry fade */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-16 md:w-20 bg-gradient-to-r from-[#0B0A09] via-[#0B0A09]/80 to-transparent z-10" />

      {/* Right Gradient Mask for smooth exit fade */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-16 md:w-20 bg-gradient-to-l from-[#0B0A09] via-[#0B0A09]/80 to-transparent z-10" />

      {/* Dual GPU-Composited Tracks (Each shifts -100% in sync without texture bloat or mobile stutter) */}
      <div
        className="animate-marquee-track"
        style={{ animationDuration: `${durationSeconds}s` }}
      >
        {trackHalf.map((item, idx) => renderItem(item, `a-${idx}`))}
      </div>
      <div
        className="animate-marquee-track"
        aria-hidden="true"
        style={{ animationDuration: `${durationSeconds}s` }}
      >
        {trackHalf.map((item, idx) => renderItem(item, `b-${idx}`))}
      </div>
    </div>
  );
}


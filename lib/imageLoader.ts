"use client";

import type { ImageLoaderProps } from "next/image";

/**
 * Custom Next.js image loader that routes ImageKit URLs directly through
 * ImageKit's edge CDN with automatic AVIF/WebP formatting and responsive width
 * resizing, eliminating `/_next/image` upstream proxy timeouts.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  if (!src) return "";
  if (src.startsWith("data:") || src.startsWith("blob:")) {
    return src;
  }

  // ImageKit CDN handles resizing, quality, and f-auto (AVIF/WebP) natively at the edge
  if (src.includes("ik.imagekit.io")) {
    if (src.includes("tr=")) {
      return src;
    }
    const q = quality || 85;
    const sep = src.includes("?") ? "&" : "?";
    return `${src}${sep}tr=w-${width},q-${q},f-auto`;
  }

  // Local static assets (/category/*.webp, /brand/*.webp, /images/*.webp) and
  // other external CDNs/uploads are already optimized and served directly with immutable caching
  return src;
}

import React from "react";

interface GenderIconProps {
  className?: string;
  strokeWidth?: number;
}

/**
 * Refined Minimalist Girl / Woman Portrait Icon
 */
export function GirlIcon({
  className = "w-4 h-4",
  strokeWidth = 1.65,
}: GenderIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Flowing hair silhouette */}
      <path d="M6.4 15.6c-.7-2.9-.4-6.9 1.3-9.1C8.8 5 10.3 4.2 12 4.2s3.2.8 4.3 2.3c1.7 2.2 2 6.2 1.3 9.1" />
      {/* Center/side hairline */}
      <path d="M8.4 9.2c1.7-.3 2.9-1.3 3.6-2.6.7 1.3 1.9 2.3 3.6 2.6" />
      {/* Face & chin */}
      <path d="M8.5 9.6v2.1c0 2.2 1.5 3.8 3.5 3.8s3.5-1.6 3.5-3.8V9.6" />
      {/* Shoulders */}
      <path d="M5 20.5c.9-2.5 3.4-3.8 7-3.8s6.1 1.3 7 3.8" />
    </svg>
  );
}

/**
 * Refined Minimalist Male / Man Portrait Icon
 */
export function MaleIcon({
  className = "w-4 h-4",
  strokeWidth = 1.65,
}: GenderIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Short structured hair contour */}
      <path d="M8.2 10.2c-.3-3.2 1.2-6 3.9-6 2.8 0 4.2 2.4 3.7 5.9" />
      {/* Hairline */}
      <path d="M8.4 8.6c1.5-.3 3.1-.4 4.3-1.2.8.7 1.8 1 2.9.9" />
      {/* Jawline & face */}
      <path d="M8.5 9.8v1.9c0 2.3 1.5 3.9 3.5 3.9s3.5-1.6 3.5-3.9V9.8" />
      {/* Shoulders & V-collar */}
      <path d="M4.8 20.5c.9-2.5 3.3-3.8 7.2-3.8s6.3 1.3 7.2 3.8" />
      <path d="M9.6 16.9L12 19.6l2.4-2.7" />
    </svg>
  );
}

export const FemaleSymbolIcon = GirlIcon;
export const MaleSymbolIcon = MaleIcon;

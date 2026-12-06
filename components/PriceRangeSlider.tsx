"use client";

import React from "react";

export const PRICE_SLIDER_MIN = 50;
export const PRICE_SLIDER_MAX = 15000;
export const PRICE_SLIDER_STEP = 50;
export const DEFAULT_PRICE_RANGE: [number, number] = [
  PRICE_SLIDER_MIN,
  PRICE_SLIDER_MAX,
];

export function isPriceRangeActive(range: [number, number]): boolean {
  return range[0] > PRICE_SLIDER_MIN || range[1] < PRICE_SLIDER_MAX;
}

export function formatPriceRangeLabel(range: [number, number]): string {
  return `₹${range[0].toLocaleString("en-IN")} – ₹${range[1].toLocaleString("en-IN")}`;
}

export function parsePriceParamToRange(
  param: string | null
): [number, number] | null {
  if (!param || param === "all") return null;
  const parts = param.split("-").map((n) => parseInt(n, 10));
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    const min = Math.max(
      PRICE_SLIDER_MIN,
      Math.min(parts[0], PRICE_SLIDER_MAX - PRICE_SLIDER_STEP)
    );
    const max = Math.min(
      PRICE_SLIDER_MAX,
      Math.max(parts[1], min + PRICE_SLIDER_STEP)
    );
    return [min, max];
  }
  return null;
}

interface PriceRangeSliderProps {
  value: [number, number];
  onChange: (next: [number, number]) => void;
}

/** Compact dual-handle INR price range slider from ₹50 to ₹15,000. */
export default function PriceRangeSlider({
  value,
  onChange,
}: PriceRangeSliderProps) {
  const [minVal, maxVal] = value;
  const span = PRICE_SLIDER_MAX - PRICE_SLIDER_MIN;
  const minPct = ((minVal - PRICE_SLIDER_MIN) / span) * 100;
  const maxPct = ((maxVal - PRICE_SLIDER_MIN) / span) * 100;

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextMin = Math.min(Number(e.target.value), maxVal - PRICE_SLIDER_STEP);
    onChange([nextMin, maxVal]);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextMax = Math.max(Number(e.target.value), minVal + PRICE_SLIDER_STEP);
    onChange([minVal, nextMax]);
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208]">
          Price (INR)
        </h4>
        <span className="text-[11px] font-semibold text-[#B8933F] bg-transparent whitespace-nowrap">
          {formatPriceRangeLabel(value)}
        </span>
      </div>

      {/* Dual-thumb range roller track */}
      <div className="relative h-5 flex items-center select-none">
        <div className="w-full h-1 bg-[#EAE3D5] rounded-full relative">
          <div
            className="absolute top-0 h-1 bg-[#B8933F] rounded-full"
            style={{
              left: `${minPct}%`,
              width: `${Math.max(maxPct - minPct, 0)}%`,
            }}
          />
        </div>

        <input
          type="range"
          min={PRICE_SLIDER_MIN}
          max={PRICE_SLIDER_MAX}
          step={PRICE_SLIDER_STEP}
          value={minVal}
          onChange={handleMinChange}
          aria-label="Minimum price in INR"
          className="price-roller-input absolute inset-0 w-full h-full m-0"
          style={{ zIndex: minVal > PRICE_SLIDER_MAX - 1000 ? 20 : 10 }}
        />

        <input
          type="range"
          min={PRICE_SLIDER_MIN}
          max={PRICE_SLIDER_MAX}
          step={PRICE_SLIDER_STEP}
          value={maxVal}
          onChange={handleMaxChange}
          aria-label="Maximum price in INR"
          className="price-roller-input absolute inset-0 w-full h-full m-0"
          style={{ zIndex: 15 }}
        />
      </div>

      <div className="flex items-center justify-between text-[10px] text-[#9E9790] mt-0.5">
        <span>₹50</span>
        <span>₹15,000</span>
      </div>
    </div>
  );
}

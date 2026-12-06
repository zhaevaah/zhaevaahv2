"use client";

import React from "react";

interface TagFilterSectionProps {
  tags: string[];
  selectedTag: string;
  onSelect: (tag: string) => void;
}

/** Compact wrap of clickable occasion, gifting, and style tag pills. */
export default function TagFilterSection({
  tags,
  selectedTag,
  onSelect,
}: TagFilterSectionProps) {
  return (
    <div>
      <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
        Tags &amp; Occasion
      </h4>
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => {
          const isActive = selectedTag === tag;
          const label = tag === "All Tags" ? "All" : tag;
          return (
            <button
              key={tag}
              type="button"
              onClick={() => onSelect(isActive && tag !== "All Tags" ? "All Tags" : tag)}
              className={`px-2.5 py-1 text-[11px] rounded-full border bg-transparent transition-colors cursor-pointer leading-none ${
                isActive
                  ? "border-[#B8933F] text-[#B8933F] font-semibold"
                  : "border-[#DDD5C7] text-[#6E675F] hover:border-[#B8933F] hover:text-[#1C1208]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

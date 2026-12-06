"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { apiGetBanners, invalidateApiCache } from "../lib/api";

const DEFAULT_DOUBLE_BANNERS = [
  {
    id: "ad-double-1",
    title: "Women's Rose Gold Necklace",
    image: "/images/ad_banner_necklace_full.jpg",
    link: "/women?category=Necklaces%20%26%20Pendants",
    alt: "Women's Rose Gold Necklace",
  },
  {
    id: "ad-double-2",
    title: "Rose Gold Ring For Women",
    image: "/images/ad_banner_ring_full.jpg",
    link: "/women?category=Diamond%20Rings",
    alt: "Rose Gold Ring For Women",
  },
];

export default function AdBannerDouble() {
  const [cards, setCards] = useState(DEFAULT_DOUBLE_BANNERS);

  useEffect(() => {
    const loadCustom = () => {
      try {
        const saved = localStorage.getItem("zhaevaah_custom_ad_double");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length >= 2) {
            setCards(parsed);
          }
        }
      } catch {}
    };

    loadCustom();

    // Fetch live from coalesced session-cached backend banners API
    const fetchDoubleBanners = () => {
      apiGetBanners("AD_DOUBLE")
        .then((data) => {
          if (data?.success && Array.isArray(data.banners) && data.banners.length >= 2) {
            setCards(
              data.banners.slice(0, 2).map((b: any, idx: number) => ({
                id: b.id || `ad-double-${idx + 1}`,
                title: b.title || (idx === 0 ? "Women's Rose Gold Necklace" : "Rose Gold Ring For Women"),
                image: b.image || (idx === 0 ? "/images/ad_banner_necklace_full.jpg" : "/images/ad_banner_ring_full.jpg"),
                link: b.link || (idx === 0 ? "/women?category=Necklaces%20%26%20Pendants" : "/women?category=Diamond%20Rings"),
                alt: b.title || `Double Banner ${idx + 1}`,
              }))
            );
          }
        })
        .catch(() => {});
    };

    fetchDoubleBanners();

    const handleUpdated = () => {
      invalidateApiCache("/banners");
      loadCustom();
      fetchDoubleBanners();
    };
    window.addEventListener("zhaevaah-home-updated", handleUpdated);
    return () => window.removeEventListener("zhaevaah-home-updated", handleUpdated);
  }, []);

  return (
    <section className="w-full py-6 sm:py-10 md:py-14 bg-white">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
          {cards.slice(0, 2).map((card, idx) => (
            <Link
              key={card.id || idx}
              href={card.link || "/women"}
              className="group relative block w-full aspect-[2/1] sm:aspect-[2.1/1] md:aspect-[2.2/1] rounded-xl sm:rounded-2xl overflow-hidden border border-[#EAE3D5]/80 bg-[#F7F6F4] shadow-xs hover:shadow-lg transition-all duration-300"
            >
              <Image
                src={card.image || (idx === 0 ? "/images/ad_banner_necklace_full.jpg" : "/images/ad_banner_ring_full.jpg")}
                alt={card.alt || card.title || `Promotional Banner ${idx + 1}`}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                loading="lazy"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

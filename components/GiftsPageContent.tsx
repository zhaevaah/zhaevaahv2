"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Filter,
  X,
  ChevronDown,
  Star,
  SlidersHorizontal,
  Grid3X3,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Gift,
} from "lucide-react";
import CollectionBannerCarousel from "./CollectionBannerCarousel";
import ProductCard from "./ProductCard";
import ProductGridSkeleton from "./skeletons/ProductGridSkeleton";
import PriceRangeSlider, {
  DEFAULT_PRICE_RANGE,
  formatPriceRangeLabel,
  isPriceRangeActive,
  parsePriceParamToRange,
} from "./PriceRangeSlider";
import TagFilterSection from "./TagFilterSection";
import { GirlIcon, MaleIcon } from "./icons/GenderIcons";
import { BannerSlide } from "../lib/collectionPageConfig";
import { CatalogProduct } from "../data/products";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import { fetchProducts } from "../redux/slices/productsSlice";
import {
  apiGetBanners,
  apiGetGiftsPageConfig,
  getCachedApiResponse,
  getCachedBanners,
  invalidateApiCache,
} from "../lib/api";
import { getAvailableFilterTags, matchesProductTag } from "../lib/productTags";

const ITEMS_PER_PAGE = 20;

const METALS = [
  "All Metals",
  "18kt Yellow Gold",
  "18kt Rose Gold",
  "14kt White Gold",
  "22kt Yellow Gold",
  "Platinum 950",
];

const GEMSTONES = [
  "All Gemstones",
  "Natural Diamond",
  "Swiss Blue Topaz",
  "Royal Sapphire",
  "Emerald",
  "Ruby",
];

export type GiftRecipient = "her" | "him" | "all";

interface GiftsPageContentProps {
  initialRecipient?: GiftRecipient;
}

const DEFAULT_GIFT_SLIDES: Record<GiftRecipient, BannerSlide[]> = {
  her: [
    {
      id: "gift-her-1",
      image: "/images/drop_cut_blue_banner.jpg",
      link: "/gifts/for-her",
      alt: "Luxury Gifts For Her Collection",
    },
    {
      id: "gift-her-2",
      image: "/images/ring_beckons_banner.jpg",
      link: "/gifts/for-her",
      alt: "Diamond Rings & Bracelets For Her",
    },
  ],
  him: [
    {
      id: "gift-him-1",
      image: "/images/ad_banner_ring_full.jpg",
      link: "/gifts/for-him",
      alt: "Luxury Gifts For Him Collection",
    },
    {
      id: "gift-him-2",
      image: "/images/ad_banner_necklace_full.jpg",
      link: "/gifts/for-him",
      alt: "Men's Signet Rings & Chains",
    },
  ],
  all: [
    {
      id: "gift-all-1",
      image: "/images/drop_cut_blue_banner.jpg",
      link: "/gifts/for-her",
      alt: "Curated Jewellery Gifts For Her & Him",
    },
    {
      id: "gift-all-2",
      image: "/images/ad_banner_ring_full.jpg",
      link: "/gifts/for-him",
      alt: "Handcrafted Diamond Gifting Vault",
    },
  ],
};

function GiftsContentInner({
  initialRecipient = "her",
}: GiftsPageContentProps) {
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const allProducts = useAppSelector((state) => state.products.items);
  const productsStatus = useAppSelector((state) => state.products.status);

  const paramRecipient = searchParams.get("for");
  const resolvedRecipient: "her" | "him" =
    paramRecipient === "him"
      ? "him"
      : paramRecipient === "her"
      ? "her"
      : initialRecipient === "him"
      ? "him"
      : "her";
  const activeRecipient = resolvedRecipient;

  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedMetal, setSelectedMetal] = useState("All Metals");
  const [selectedGemstone, setSelectedGemstone] = useState("All Gemstones");
  const [selectedTag, setSelectedTag] = useState("All Tags");
  const [priceRange, setPriceRange] = useState<[number, number]>(DEFAULT_PRICE_RANGE);
  const [minRating, setMinRating] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState("featured");
  const [currentPage, setCurrentPage] = useState(1);
  const [gridCols, setGridCols] = useState<3 | 4>(4);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [bannerSlides, setBannerSlides] = useState<BannerSlide[]>(
    DEFAULT_GIFT_SLIDES[activeRecipient]
  );
  const [giftsCopy, setGiftsCopy] = useState({
    herBannerEnabled: true,
    himBannerEnabled: true,
    herTabLabel: "FOR HER",
    himTabLabel: "FOR HIM",
    herStripText: "Curated Diamond Solitaires, Earrings & Heirloom Gifts For Her",
    himStripText: "Signature Signet Rings, Chains & Architectural Gifts For Him",
  });
  const [isBannersLoading, setIsBannersLoading] = useState(false);
  const prevFilterSigRef = useRef<string | null>(null);

  useEffect(() => {
    setIsHydrated(true);
    if (allProducts.length === 0 || !getCachedApiResponse("/products?limit=100")) {
      dispatch(fetchProducts({ limit: 100 }));
    }
  }, [dispatch, allProducts.length]);

  useEffect(() => {
    let isMounted = true;
    const bannerType = activeRecipient === "him" ? "MEN" : "WOMEN";

    const applyBannerRes = (res: any) => {
      if (res?.success && Array.isArray(res.banners) && res.banners.length > 0) {
        setBannerSlides(
          res.banners.map((b: any, idx: number) => ({
            id: b.id || `gift-banner-${idx}`,
            image: b.image,
            link: b.link || (activeRecipient === "him" ? "/gifts/for-him" : "/gifts/for-her"),
            alt: b.title || "Curated Jewellery Gifts",
          }))
        );
      } else {
        setBannerSlides(DEFAULT_GIFT_SLIDES[activeRecipient]);
      }
    };

    const loadGiftBanners = async (bypassCache = false) => {
      if (bypassCache) invalidateApiCache("/banners");
      try {
        if (isMounted) setIsBannersLoading(true);
        const giftsRes = await apiGetGiftsPageConfig().catch(() => null);
        if (isMounted && giftsRes?.success && giftsRes?.config) {
          const cfg = giftsRes.config;
          setGiftsCopy({
            herBannerEnabled: cfg.herBannerEnabled ?? true,
            himBannerEnabled: cfg.himBannerEnabled ?? true,
            herTabLabel: cfg.herTabLabel || "FOR HER",
            himTabLabel: cfg.himTabLabel || "FOR HIM",
            herStripText:
              cfg.herStripText || "Curated Diamond Solitaires, Earrings & Heirloom Gifts For Her",
            himStripText:
              cfg.himStripText || "Signature Signet Rings, Chains & Architectural Gifts For Him",
          });

          const dedicatedSlides =
            activeRecipient === "him" ? cfg.himSlides : cfg.herSlides;
          if (Array.isArray(dedicatedSlides) && dedicatedSlides.length > 0) {
            setBannerSlides(dedicatedSlides);
            setIsBannersLoading(false);
            return;
          }
        }

        const cached = !bypassCache ? getCachedBanners(bannerType) : null;
        if (cached) {
          if (isMounted) applyBannerRes(cached);
          return;
        }
        const res = await apiGetBanners(bannerType);
        if (isMounted) applyBannerRes(res);
      } catch {
        if (isMounted) setBannerSlides(DEFAULT_GIFT_SLIDES[activeRecipient]);
      } finally {
        if (isMounted) setIsBannersLoading(false);
      }
    };

    loadGiftBanners(false);
    const handleRefresh = () => loadGiftBanners(true);
    window.addEventListener("zhaevaah-home-updated", handleRefresh);
    return () => {
      isMounted = false;
      window.removeEventListener("zhaevaah-home-updated", handleRefresh);
    };
  }, [activeRecipient]);

  // Brief shimmer only when filter controls change after mount
  useEffect(() => {
    if (!isHydrated) return;
    const sig = `${activeRecipient}|${selectedCategory}|${selectedMetal}|${selectedGemstone}|${selectedTag}|${priceRange[0]}-${priceRange[1]}|${minRating}|${sortBy}|${currentPage}`;
    if (prevFilterSigRef.current === null) {
      prevFilterSigRef.current = sig;
      return;
    }
    if (prevFilterSigRef.current === sig) return;
    prevFilterSigRef.current = sig;

    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 180);
    return () => clearTimeout(timer);
  }, [
    activeRecipient,
    selectedCategory,
    selectedMetal,
    selectedGemstone,
    selectedTag,
    priceRange,
    minRating,
    sortBy,
    currentPage,
    isHydrated,
  ]);

  useEffect(() => {
    const price = searchParams.get("price");
    const parsedRange = parsePriceParamToRange(price);
    if (parsedRange) setPriceRange(parsedRange);

    const tagParam = searchParams.get("tag");
    if (tagParam) setSelectedTag(tagParam);
  }, [searchParams]);

  // Base products matching "Gift For Her" or "Gift For Him" tags
  const baseGiftProducts: CatalogProduct[] = useMemo(() => {
    return allProducts.filter((product) => {
      if (activeRecipient === "her") {
        return matchesProductTag(product, "Gift For Her");
      }
      if (activeRecipient === "him") {
        return matchesProductTag(product, "Gift For Him");
      }
      return (
        matchesProductTag(product, "Gift For Her") ||
        matchesProductTag(product, "Gift For Him") ||
        matchesProductTag(product, "Couple") ||
        matchesProductTag(product, "Anniversary")
      );
    });
  }, [allProducts, activeRecipient]);

  const availableCategories = useMemo(() => {
    const cats = new Set<string>(["All Categories"]);
    baseGiftProducts.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [baseGiftProducts]);

  const availableTags = useMemo(() => {
    const scope =
      activeRecipient === "her" ? "women" : activeRecipient === "him" ? "men" : "all";
    return getAvailableFilterTags(baseGiftProducts, scope);
  }, [baseGiftProducts, activeRecipient]);

  const filteredProducts = useMemo(() => {
    return baseGiftProducts
      .filter((product) => {
        if (selectedCategory !== "All Categories" && product.category !== selectedCategory) {
          return false;
        }
        if (selectedTag !== "All Tags" && !matchesProductTag(product, selectedTag)) {
          return false;
        }
        if (selectedMetal !== "All Metals" && product.metal !== selectedMetal) {
          return false;
        }
        if (selectedGemstone !== "All Gemstones" && product.gemstone !== selectedGemstone) {
          return false;
        }
        if (
          isPriceRangeActive(priceRange) &&
          (product.priceNum < priceRange[0] || product.priceNum > priceRange[1])
        ) {
          return false;
        }
        if (minRating !== null && product.rating < minRating) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-low") return a.priceNum - b.priceNum;
        if (sortBy === "price-high") return b.priceNum - a.priceNum;
        if (sortBy === "rating") return b.rating - a.rating;
        return 0;
      });
  }, [
    baseGiftProducts,
    selectedCategory,
    selectedTag,
    selectedMetal,
    selectedGemstone,
    priceRange,
    minRating,
    sortBy,
  ]);

  const totalProducts = filteredProducts.length;
  const totalPages = Math.ceil(totalProducts / ITEMS_PER_PAGE) || 1;
  const activePage = Math.min(currentPage, totalPages);
  const startIndex = (activePage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalProducts);
  const currentProducts = filteredProducts.slice(startIndex, endIndex);

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 300, behavior: "smooth" });
  };

  const handleResetFilters = () => {
    setSelectedCategory("All Categories");
    setSelectedMetal("All Metals");
    setSelectedGemstone("All Gemstones");
    setSelectedTag("All Tags");
    setPriceRange(DEFAULT_PRICE_RANGE);
    setMinRating(null);
    setSortBy("featured");
    setCurrentPage(1);
  };

  const hasActiveFilters =
    selectedCategory !== "All Categories" ||
    selectedMetal !== "All Metals" ||
    selectedGemstone !== "All Gemstones" ||
    selectedTag !== "All Tags" ||
    isPriceRangeActive(priceRange) ||
    minRating !== null;

  const showInitialSkeleton =
    productsStatus === "loading" && allProducts.length === 0;

  const isHerActive = activeRecipient === "her";
  const activeSurfaceColor = isHerActive ? "#C6AC95" : "#2B2824";
  const showUpperBanner = isHerActive
    ? giftsCopy.herBannerEnabled
    : giftsCopy.himBannerEnabled;

  return (
    <div className="w-full bg-[#FAF9F7] pt-3 sm:pt-4 pb-10 font-poppins">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* 1. Upper Banner */}
        {showUpperBanner && (
          <CollectionBannerCarousel
            isLoading={isBannersLoading}
            slides={bannerSlides}
            fallbackImage={
              activeRecipient === "him"
                ? "/images/ad_banner_ring_full.jpg"
                : "/images/drop_cut_blue_banner.jpg"
            }
          />
        )}

        {/* 2. Centered Recipient Tabs (Active tab flows seamlessly into the container below) */}
        <div className="flex items-end justify-center gap-3 sm:gap-4 mt-4 sm:mt-6 px-4">
          {/* FOR HER Tab */}
          <Link
            href="/gifts/for-her"
            className={`relative inline-flex items-center justify-center gap-2 sm:gap-2.5 transition-all select-none ${
              isHerActive
                ? "bg-[#C6AC95] text-[#2C2621] rounded-t-[20px] sm:rounded-t-[24px] px-5 sm:px-9 pt-2.5 sm:pt-3 pb-3 sm:pb-3.5 z-10"
                : "bg-[#C6AC95] text-[#2C2621] rounded-full px-5 sm:px-9 py-2 sm:py-2.5 mb-1.5 sm:mb-2 hover:brightness-95 shadow-xs"
            }`}
          >
            {isHerActive && (
              <>
                <svg
                  viewBox="0 0 24 24"
                  className="absolute bottom-0 -left-5 sm:-left-6 w-5 h-5 sm:w-6 sm:h-6 pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M24 0V24H0C13.255 24 24 13.255 24 0Z" fill="#C6AC95" />
                </svg>
                <svg
                  viewBox="0 0 24 24"
                  className="absolute bottom-0 -right-5 sm:-right-6 w-5 h-5 sm:w-6 sm:h-6 pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M0 0V24H24C10.745 24 0 13.255 0 0Z" fill="#C6AC95" />
                </svg>
              </>
            )}
            <GirlIcon className="w-5 h-5 shrink-0" />
            <span className="font-serif-luxury text-xs sm:text-sm tracking-[0.12em] uppercase font-medium">
              {giftsCopy.herTabLabel}
            </span>
          </Link>

          {/* FOR HIM Tab */}
          <Link
            href="/gifts/for-him"
            className={`relative inline-flex items-center justify-center gap-2 sm:gap-2.5 transition-all select-none ${
              !isHerActive
                ? "bg-[#2B2824] text-[#C5AE82] rounded-t-[20px] sm:rounded-t-[24px] px-5 sm:px-9 pt-2.5 sm:pt-3 pb-3 sm:pb-3.5 z-10"
                : "bg-[#2B2824] text-[#C5AE82] rounded-full px-5 sm:px-9 py-2 sm:py-2.5 mb-1.5 sm:mb-2 hover:bg-[#1C1208] shadow-xs"
            }`}
          >
            {!isHerActive && (
              <>
                <svg
                  viewBox="0 0 24 24"
                  className="absolute bottom-0 -left-5 sm:-left-6 w-5 h-5 sm:w-6 sm:h-6 pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M24 0V24H0C13.255 24 24 13.255 24 0Z" fill="#2B2824" />
                </svg>
                <svg
                  viewBox="0 0 24 24"
                  className="absolute bottom-0 -right-5 sm:-right-6 w-5 h-5 sm:w-6 sm:h-6 pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M0 0V24H24C10.745 24 0 13.255 0 0Z" fill="#2B2824" />
                </svg>
              </>
            )}
            <MaleIcon className="w-5 h-5 shrink-0" />
            <span className="font-serif-luxury text-xs sm:text-sm tracking-[0.12em] uppercase font-medium">
              {giftsCopy.himTabLabel}
            </span>
          </Link>
        </div>

        {/* 3. Connected Continuation Panel matching active tab */}
        <div
          style={{ backgroundColor: activeSurfaceColor }}
          className="rounded-2xl sm:rounded-3xl p-1.5 sm:p-3 transition-colors duration-300"
        >
          {/* Different Editorial Theme Strip for For Her vs For Him */}
          <div
            className={`px-3 pt-1.5 pb-2.5 sm:pb-3 flex items-center justify-center gap-2 text-center ${
              isHerActive ? "text-[#2C2621]" : "text-[#C5AE82]"
            }`}
          >
            {isHerActive ? (
              <>
                <GirlIcon className="w-4 h-4 shrink-0 hidden xs:inline-block" />
                <span className="text-[10.5px] sm:text-xs tracking-[0.15em] uppercase font-medium">
                  {giftsCopy.herStripText}
                </span>
              </>
            ) : (
              <>
                <MaleIcon className="w-4 h-4 shrink-0 hidden xs:inline-block" />
                <span className="text-[10.5px] sm:text-xs tracking-[0.15em] uppercase font-medium">
                  {giftsCopy.himStripText}
                </span>
              </>
            )}
          </div>

          <div
            className={`rounded-xl sm:rounded-2xl p-3 sm:p-5 lg:p-6 ${
              isHerActive ? "bg-[#FAF9F7]" : "bg-[#F7F6F4]"
            }`}
          >

        {/* Mobile Filter & Sort Toolbar */}
        <div id="catalog-section" className="mb-2 sm:mb-3 pt-0">
          <div className="lg:hidden flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF9F7] hover:bg-[#F2ECE2] active:scale-95 border border-[#DDD5C7] rounded-full text-xs font-medium text-[#1C1208] shadow-2xs transition-all"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#B8933F]" />
              <span>Filters</span>
              {hasActiveFilters && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#B8933F]" />
              )}
            </button>

            <span className="text-[11px] text-[#767069] font-medium truncate">
              {totalProducts} products
            </span>

            <div className="relative flex items-center">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort gifts"
                className="appearance-none bg-[#FAF9F7] border border-[#DDD5C7] rounded-full pl-3 pr-7 py-1.5 text-[11px] font-medium text-[#1C1208] focus:outline-none focus:border-[#B8933F]"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
              <ChevronDown className="w-3 h-3 text-[#767069] absolute right-2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Two-Column Sidebar + Products */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3 bg-transparent p-0 pr-2 space-y-3.5 sticky top-24">
            <div className="flex items-center justify-between border-b border-[#EAE3D5] pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#B8933F]" />
                <h3 className="font-montserrat text-xs font-semibold uppercase tracking-wider text-[#1C1208]">
                  Filters
                </h3>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#C38B75] hover:underline font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Categories */}
            <div>
              <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                Categories
              </h4>
              <div className="space-y-0.5 max-h-48 overflow-y-auto pr-1">
                {availableCategories.map((cat) => {
                  const count =
                    cat === "All Categories"
                      ? baseGiftProducts.length
                      : baseGiftProducts.filter((p) => p.category === cat).length;

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setCurrentPage(1);
                      }}
                      className={`w-full flex items-center justify-between text-xs py-1 px-0 bg-transparent transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? "text-[#B8933F] font-semibold"
                          : "text-[#6E675F] hover:text-[#1C1208]"
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      <span className="text-[11px] text-[#A89F95]">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tags */}
            <div className="border-t border-[#EAE3D5] pt-3">
              <TagFilterSection
                tags={availableTags}
                selectedTag={selectedTag}
                onSelect={(tag) => {
                  setSelectedTag(tag);
                  setCurrentPage(1);
                }}
              />
            </div>

            {/* Price Roller */}
            <div className="border-t border-[#EAE3D5] pt-3">
              <PriceRangeSlider
                value={priceRange}
                onChange={(next) => {
                  setPriceRange(next);
                  setCurrentPage(1);
                }}
              />
            </div>

            {/* Ratings */}
            <div className="border-t border-[#EAE3D5] pt-3">
              <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                Ratings
              </h4>
              <div className="space-y-0.5 text-xs">
                {[5, 4.5, 4.0].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => {
                      setMinRating(minRating === starVal ? null : starVal);
                      setCurrentPage(1);
                    }}
                    className={`w-full flex items-center justify-between py-1 px-0 bg-transparent transition-colors cursor-pointer ${
                      minRating === starVal
                        ? "text-[#B8933F] font-semibold"
                        : "text-[#6E675F] hover:text-[#1C1208]"
                    }`}
                  >
                    <div className="flex items-center gap-1 text-[#E69C24]">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${
                            s <= Math.floor(starVal)
                              ? "fill-[#E69C24]"
                              : "stroke-[1.5]"
                          }`}
                        />
                      ))}
                      <span className="text-xs text-[#1C1208] ml-1.5 font-medium">
                        {starVal === 5 ? "5.0 only" : `${starVal} & above`}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Metal */}
            <div className="border-t border-[#EAE3D5] pt-3">
              <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                Metal / Gold Purity
              </h4>
              <div className="space-y-0.5">
                {METALS.map((metal) => (
                  <button
                    key={metal}
                    type="button"
                    onClick={() => {
                      setSelectedMetal(metal);
                      setCurrentPage(1);
                    }}
                    className={`w-full text-left text-xs py-1 px-0 bg-transparent transition-colors cursor-pointer ${
                      selectedMetal === metal
                        ? "text-[#B8933F] font-semibold"
                        : "text-[#6E675F] hover:text-[#1C1208]"
                    }`}
                  >
                    {metal}
                  </button>
                ))}
              </div>
            </div>

            {/* Gemstone */}
            <div className="border-t border-[#EAE3D5] pt-3">
              <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                Gemstone
              </h4>
              <div className="space-y-0.5">
                {GEMSTONES.map((gem) => (
                  <button
                    key={gem}
                    type="button"
                    onClick={() => {
                      setSelectedGemstone(gem);
                      setCurrentPage(1);
                    }}
                    className={`w-full text-left text-xs py-1 px-0 bg-transparent transition-colors cursor-pointer ${
                      selectedGemstone === gem
                        ? "text-[#B8933F] font-semibold"
                        : "text-[#6E675F] hover:text-[#1C1208]"
                    }`}
                  >
                    {gem}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Products Grid */}
          <main className="lg:col-span-9 flex flex-col">
            {/* Desktop Top Bar */}
            <div className="hidden lg:flex bg-transparent border-b border-[#EAE3D5] pb-2.5 mb-4 items-center justify-between gap-4">
              <div className="text-xs text-[#767069]">
                Showing{" "}
                <span className="font-semibold text-[#1C1208]">
                  {totalProducts > 0 ? startIndex + 1 : 0}–{endIndex}
                </span>{" "}
                of <span className="font-semibold text-[#1C1208]">{totalProducts}</span> gifts
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-[#767069]">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-transparent border border-[#DDD5C7] rounded-lg px-3 py-1.5 text-xs text-[#1C1208] focus:outline-none focus:border-[#B8933F] cursor-pointer"
                  >
                    <option value="featured">Featured</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Customer Rating</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGridCols(3)}
                    title="3 Columns"
                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      gridCols === 3
                        ? "bg-[#EAE3D5]/75 text-[#1C1208] border-[#DDD5C7]"
                        : "bg-transparent text-[#767069] border-[#DDD5C7] hover:text-[#1C1208]"
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setGridCols(4)}
                    title="4 Columns"
                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      gridCols === 4
                        ? "bg-[#EAE3D5]/75 text-[#1C1208] border-[#DDD5C7]"
                        : "bg-transparent text-[#767069] border-[#DDD5C7] hover:text-[#1C1208]"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Chips */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 mb-5 p-3 bg-white border border-[#EAE3D5] rounded-xl">
                <span className="text-[11px] uppercase tracking-wider text-[#767069] font-medium mr-1">
                  Active Filters:
                </span>
                {selectedCategory !== "All Categories" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    {selectedCategory}
                    <button type="button" onClick={() => setSelectedCategory("All Categories")}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {selectedTag !== "All Tags" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    Tag: {selectedTag}
                    <button type="button" onClick={() => setSelectedTag("All Tags")}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {isPriceRangeActive(priceRange) && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    Price: {formatPriceRangeLabel(priceRange)}
                    <button type="button" onClick={() => setPriceRange(DEFAULT_PRICE_RANGE)}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {minRating !== null && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    Rating: {minRating}★+
                    <button type="button" onClick={() => setMinRating(null)}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {selectedMetal !== "All Metals" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    {selectedMetal}
                    <button type="button" onClick={() => setSelectedMetal("All Metals")}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {selectedGemstone !== "All Gemstones" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    {selectedGemstone}
                    <button type="button" onClick={() => setSelectedGemstone("All Gemstones")}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs text-[#C38B75] underline ml-auto hover:text-[#1C1208]"
                >
                  Clear All
                </button>
              </div>
            )}

            {/* Product Grid */}
            {showInitialSkeleton || isLoading ? (
              <ProductGridSkeleton count={gridCols === 3 ? 6 : 8} cols={gridCols} />
            ) : currentProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#EAE3D5] p-16 text-center">
                <Gift className="w-12 h-12 text-[#d1cbc3] mx-auto mb-3 stroke-[1.2]" />
                <h3 className="font-montserrat text-lg font-semibold text-[#1C1208] mb-1">
                  No matching gift pieces found
                </h3>
                <p className="text-xs text-[#767069] mb-5">
                  Try clearing your filters or switching gift recipient.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-6 py-2.5 bg-[#B8933F] hover:bg-[#9E792B] text-white text-xs uppercase font-medium tracking-wider rounded-xl cursor-pointer transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div
                className={`grid gap-1.5 sm:gap-2.5 lg:gap-3 ${
                  gridCols === 3
                    ? "grid-cols-2 lg:grid-cols-3"
                    : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                }`}
              >
                {currentProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-12 pt-6 border-t border-[#EAE3D5] flex flex-col sm:flex-row items-center justify-between gap-4">
                <span className="text-xs text-[#767069]">
                  Page <strong className="text-[#1C1208]">{activePage}</strong> of{" "}
                  <strong className="text-[#1C1208]">{totalPages}</strong> ({totalProducts} items)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage - 1)}
                    disabled={activePage <= 1}
                    className="px-3.5 py-2 border border-[#DDD5C7] rounded-xl bg-white text-xs uppercase font-medium text-[#1C1208] hover:border-[#B8933F] hover:text-[#B8933F] disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage + 1)}
                    disabled={activePage >= totalPages}
                    className="px-3.5 py-2 border border-[#DDD5C7] rounded-xl bg-white text-xs uppercase font-medium text-[#1C1208] hover:border-[#B8933F] hover:text-[#B8933F] disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 max-w-xs w-full bg-white shadow-2xl p-4 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-[#EAE3D5] pb-2.5">
                <h3 className="font-montserrat text-xs font-semibold uppercase tracking-wider text-[#1C1208]">
                  Filter Gifts
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1 text-[#767069]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                  Categories
                </h4>
                <div className="space-y-0.5 max-h-40 overflow-y-auto pr-1 text-xs">
                  {availableCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setCurrentPage(1);
                      }}
                      className={`w-full text-left py-1 px-2 rounded-lg flex items-center justify-between cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-[#FAF6EE] text-[#B8933F] font-semibold"
                          : "text-[#6E675F]"
                      }`}
                    >
                      <span>{cat}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#f0ece5] pt-3">
                <TagFilterSection
                  tags={availableTags}
                  selectedTag={selectedTag}
                  onSelect={(tag) => {
                    setSelectedTag(tag);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="border-t border-[#f0ece5] pt-3">
                <PriceRangeSlider
                  value={priceRange}
                  onChange={(next) => {
                    setPriceRange(next);
                    setCurrentPage(1);
                  }}
                />
              </div>

              <div className="border-t border-[#f0ece5] pt-3">
                <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                  Ratings
                </h4>
                <div className="space-y-0.5 text-xs">
                  {[5, 4.5, 4.0].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => {
                        setMinRating(minRating === starVal ? null : starVal);
                        setCurrentPage(1);
                      }}
                      className={`w-full flex items-center justify-between py-1 px-2 rounded-lg cursor-pointer ${
                        minRating === starVal ? "bg-[#FAF6EE] text-[#B8933F]" : "text-[#6E675F]"
                      }`}
                    >
                      <span>{starVal}★ &amp; above</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#f0ece5] pt-3">
                <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                  Metal
                </h4>
                <div className="space-y-0.5 max-h-32 overflow-y-auto text-xs">
                  {METALS.map((metal) => (
                    <button
                      key={metal}
                      type="button"
                      onClick={() => {
                        setSelectedMetal(metal);
                        setCurrentPage(1);
                      }}
                      className={`w-full text-left py-1 px-2 rounded-lg cursor-pointer ${
                        selectedMetal === metal
                          ? "bg-[#FAF6EE] text-[#B8933F] font-semibold"
                          : "text-[#6E675F]"
                      }`}
                    >
                      {metal}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#f0ece5] pt-3">
                <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                  Gemstone
                </h4>
                <div className="space-y-0.5 max-h-32 overflow-y-auto text-xs">
                  {GEMSTONES.map((gem) => (
                    <button
                      key={gem}
                      type="button"
                      onClick={() => {
                        setSelectedGemstone(gem);
                        setCurrentPage(1);
                      }}
                      className={`w-full text-left py-1 px-2 rounded-lg cursor-pointer ${
                        selectedGemstone === gem
                          ? "bg-[#FAF6EE] text-[#B8933F] font-semibold"
                          : "text-[#6E675F]"
                      }`}
                    >
                      {gem}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EAE3D5] flex gap-2 mt-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-2.5 bg-[#B8933F] text-white text-xs uppercase font-semibold rounded-xl cursor-pointer"
              >
                Show {totalProducts} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GiftsPageContent({
  initialRecipient = "all",
}: GiftsPageContentProps) {
  return (
    <React.Suspense
      fallback={
        <div className="max-w-[1360px] mx-auto px-4 py-16">
          <ProductGridSkeleton count={8} cols={4} />
        </div>
      }
    >
      <GiftsContentInner initialRecipient={initialRecipient} />
    </React.Suspense>
  );
}

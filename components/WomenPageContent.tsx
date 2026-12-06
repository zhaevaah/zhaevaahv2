"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Filter,
  X,
  Star,
  SlidersHorizontal,
  Grid3X3,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  Sparkles,
  Check,
  Copy,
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
import { getAvailableFilterTags, matchesProductTag } from "../lib/productTags";
import { WOMENS_CATEGORIES, CatalogProduct } from "../data/products";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import { fetchWomensProducts, fetchCategories } from "../redux/slices/productsSlice";
import { resolveCategoryImage } from "../lib/categoryImages";
import {
  CollectionPageConfig,
  DEFAULT_WOMENS_PAGE_CONFIG,
} from "../lib/collectionPageConfig";
import { apiGetBanners, getCachedBanners, invalidateApiCache } from "../lib/api";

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

function WomenContentInner() {
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const womensProducts = useAppSelector((state) => state.products.womensItems);
  const productsStatus = useAppSelector((state) => state.products.status);
  const backendCategories = useAppSelector((state) => state.products.categories);

  // Filter States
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

  // Admin Customization Dynamic States
  const [collectionConfig, setCollectionConfig] = useState<CollectionPageConfig>(DEFAULT_WOMENS_PAGE_CONFIG);
  const [customCategories, setCustomCategories] = useState<any[]>([]);
  const [couponCopied, setCouponCopied] = useState(false);
  const [isBannersLoading, setIsBannersLoading] = useState(true);

  useEffect(() => {
    setIsHydrated(true);
    if (womensProducts.length === 0) {
      dispatch(fetchWomensProducts({ limit: 100 }));
    }
    if (backendCategories.length === 0) {
      dispatch(fetchCategories("women"));
    }

    const loadConfig = async () => {
      try {
        const saved = localStorage.getItem("zhaevaah_womens_page_config");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.hero) setCollectionConfig(parsed);
        }
        const savedCats = localStorage.getItem("zhaevaah_custom_categories");
        if (savedCats) {
          const parsedCats = JSON.parse(savedCats);
          if (Array.isArray(parsedCats) && parsedCats.length > 0) setCustomCategories(parsedCats);
        }
      } catch {}

      // Load dynamic banners from session cache or backend once
      try {
        const cachedRes = getCachedBanners("WOMEN");
        if (!cachedRes) {
          setIsBannersLoading(true);
        }
        const res = cachedRes || (await apiGetBanners("WOMEN"));
        const backendBanners = (res as any)?.banners || [];
        if (Array.isArray(backendBanners) && backendBanners.length > 0) {
          const mappedSlides = backendBanners.map((b: any, idx: number) => ({
            id: b.id || `w-backend-slide-${idx}`,
            image: b.image,
            link: b.link || "/women",
            alt: b.title || b.subtitle || "Women's Collection Promotional Banner",
          }));
          setCollectionConfig((prev) => ({
            ...prev,
            promoBanner: {
              ...prev.promoBanner,
              slides: mappedSlides,
            },
          }));
        }
      } catch (bannerErr) {
        console.warn("[WomenPage] Error loading backend banners:", bannerErr);
      } finally {
        setIsBannersLoading(false);
      }
    };

    loadConfig();

    const handleRefresh = () => {
      invalidateApiCache("/banners");
      invalidateApiCache("/products/categories");
      loadConfig();
    };

    window.addEventListener("zhaevaah-collection-updated", handleRefresh);
    window.addEventListener("zhaevaah-categories-updated", handleRefresh);
    return () => {
      window.removeEventListener("zhaevaah-collection-updated", handleRefresh);
      window.removeEventListener("zhaevaah-categories-updated", handleRefresh);
    };
  }, [dispatch, womensProducts.length, backendCategories.length]);

  const productsList = womensProducts;
  const prevFilterSigRef = React.useRef<string | null>(null);

  // Trigger brief feedback only when user changes filters, page, or sort (not on mount)
  useEffect(() => {
    if (!isHydrated) return;
    const sig = `${selectedCategory}|${selectedMetal}|${selectedGemstone}|${selectedTag}|${priceRange[0]}-${priceRange[1]}|${minRating}|${sortBy}|${currentPage}`;
    if (prevFilterSigRef.current === null) {
      prevFilterSigRef.current = sig;
      return;
    }
    if (prevFilterSigRef.current === sig) return;
    prevFilterSigRef.current = sig;
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 180);
    return () => clearTimeout(timer);
  }, [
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

  // Sync initial state from URL query parameters if present
  useEffect(() => {
    const cat = searchParams.get("category");
    if (cat) {
      const matchInDb = activeBackendCategories.find(
        (c) => c.slug?.toLowerCase() === cat.toLowerCase() || c.name.toLowerCase() === cat.toLowerCase()
      );
      if (matchInDb) {
        setSelectedCategory(matchInDb.name);
      } else if (availableCategories.includes(cat) || cat === "All Categories") {
        setSelectedCategory(cat);
      }
    }
    const metal = searchParams.get("metal");
    if (metal && (METALS.includes(metal) || metal === "All Metals")) {
      setSelectedMetal(metal);
    }
    const gem = searchParams.get("gemstone");
    if (gem && (GEMSTONES.includes(gem) || gem === "All Gemstones")) {
      setSelectedGemstone(gem);
    }
    const tagParam = searchParams.get("tag");
    if (tagParam) {
      setSelectedTag(tagParam);
    }
    const price = searchParams.get("price");
    const parsedRange = parsePriceParamToRange(price);
    if (parsedRange) {
      setPriceRange(parsedRange);
    }
    const rating = searchParams.get("rating");
    if (rating) {
      const parsedRating = parseFloat(rating);
      if (!isNaN(parsedRating)) setMinRating(parsedRating);
    }
    const sort = searchParams.get("sort");
    if (sort) {
      setSortBy(sort);
    }
    const page = searchParams.get("page");
    if (page) {
      const parsedPage = parseInt(page, 10);
      if (!isNaN(parsedPage) && parsedPage >= 1) setCurrentPage(parsedPage);
    }
  }, [searchParams]);

  // All baseline women's items for counting
  const baseWomenProducts = useMemo(() => {
    return productsList.filter(
      (p) =>
        p.gender === "women" ||
        (!p.gender &&
          !p.category.toLowerCase().includes("men") &&
          !p.title.toLowerCase().includes("men"))
    );
  }, [productsList]);

  // Active Categories from backend DB
  const activeBackendCategories = useMemo(() => {
    return backendCategories.filter(
      (c) =>
        c.gender?.toLowerCase() === "women" ||
        c.gender?.toLowerCase() === "all" ||
        !c.gender
    );
  }, [backendCategories]);

  // Curated Categories Showcase Ribbon (Matching User Admin Screenshot)
  const showcaseCategories = useMemo(() => {
    if (activeBackendCategories.length > 0) {
      return activeBackendCategories.map((c) => ({
        id: c.id || c.slug || c.name,
        name: c.name,
        slug: c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        image: resolveCategoryImage(c.name, c.image, c.gender || "women"),
        badge: c.badge || undefined,
        itemCount: c.itemCount || `${c.count || 0} Designs`,
      }));
    }
    return collectionConfig.curatedCategories || [];
  }, [activeBackendCategories, collectionConfig.curatedCategories]);

  // Dynamic categories merging backend DB with admin custom categories
  const availableCategories = useMemo(() => {
    if (activeBackendCategories.length > 0) {
      return ["All Categories", ...activeBackendCategories.map((c) => c.name)];
    }
    const list = [...WOMENS_CATEGORIES];
    customCategories
      .filter((c) => c.gender === "women" || c.gender === "all" || !c.gender)
      .forEach((c) => {
        if (!list.includes(c.name)) {
          list.push(c.name);
        }
      });
    return list;
  }, [activeBackendCategories, customCategories]);

  const availableTags = useMemo(
    () => getAvailableFilterTags(baseWomenProducts, "women"),
    [baseWomenProducts]
  );

  // Filter logic (identical to Shop)
  const filteredProducts = useMemo(() => {
    return baseWomenProducts
      .filter((product) => {
        // Category filter (support matching DB name and slug)
        if (selectedCategory !== "All Categories") {
          const selNorm = selectedCategory.toLowerCase().trim();
          const prodCatNorm = (product.category || "").toLowerCase().trim();
          const targetInDb = activeBackendCategories.find(
            (b) => b.name.toLowerCase() === selNorm || b.slug?.toLowerCase() === selNorm
          );
          const matches =
            prodCatNorm === selNorm ||
            (targetInDb && prodCatNorm === targetInDb.name.toLowerCase()) ||
            prodCatNorm.includes(selNorm) ||
            selNorm.includes(prodCatNorm);
          if (!matches) {
            return false;
          }
        }

        // Tag filter
        if (selectedTag !== "All Tags" && !matchesProductTag(product, selectedTag)) {
          return false;
        }

        // Metal filter
        if (
          selectedMetal !== "All Metals" &&
          product.metal !== selectedMetal
        ) {
          return false;
        }

        // Gemstone filter
        if (
          selectedGemstone !== "All Gemstones" &&
          product.gemstone !== selectedGemstone
        ) {
          return false;
        }

        // Price filter (roller ₹50 – ₹15,000 when moved from default)
        if (
          isPriceRangeActive(priceRange) &&
          (product.priceNum < priceRange[0] || product.priceNum > priceRange[1])
        ) {
          return false;
        }

        // Rating filter
        if (minRating !== null && product.rating < minRating) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-low") return a.priceNum - b.priceNum;
        if (sortBy === "price-high") return b.priceNum - a.priceNum;
        if (sortBy === "rating") return b.rating - a.rating;
        return 0; // featured/default
      });
  }, [
    baseWomenProducts,
    selectedCategory,
    selectedMetal,
    selectedGemstone,
    selectedTag,
    priceRange,
    minRating,
    sortBy,
  ]);

  // Pagination calculations: 20 per page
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

  return (
    <div className="w-full bg-[#FAF9F7] pt-3 sm:pt-4 pb-10 font-poppins">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* 16:9 Image-Only Promotional Carousel */}
        {collectionConfig.promoBanner?.enabled !== false && (
          <CollectionBannerCarousel
            isLoading={isBannersLoading}
            slides={
              collectionConfig.promoBanner?.slides && collectionConfig.promoBanner.slides.length > 0
                ? collectionConfig.promoBanner.slides
                : [
                    {
                      id: "w-slide-1",
                      image: collectionConfig.promoBanner?.bgImage || "/images/drop_cut_blue_banner.jpg",
                      link: "/women?category=diamond-rings",
                      alt: "Fine Blue Gemstone Collection",
                    },
                    {
                      id: "w-slide-2",
                      image: "/images/ring_beckons_banner.jpg",
                      link: "/women?category=solitaire-rings",
                      alt: "Solitaire Symphony Rings",
                    },
                    {
                      id: "w-slide-3",
                      image: "/images/ad_banner_necklace_full.jpg",
                      link: "/women?category=diamond-pendant",
                      alt: "Couture Necklaces Atelier",
                    },
                  ]
            }
            fallbackImage="/images/drop_cut_blue_banner.jpg"
          />
        )}

        {/* Section Marker & Mobile Filter Bar */}
        <div id="catalog-section" className="mb-2 sm:mb-3 pt-0">
          {/* Compact Mobile Filter & Sort Toolbar (Single Row, ultra space-saving) */}
          <div className="lg:hidden flex items-center justify-between gap-2">
            {/* Compact Filter Pill Button */}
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

            {/* Product Counter */}
            <span className="text-[11px] text-[#767069] font-medium truncate">
              {totalProducts} products
            </span>

            {/* Compact Sort Select */}
            <div className="relative flex items-center">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs bg-white border border-[#DDD5C7] rounded-full pl-2.5 pr-6 py-1.5 text-[#1C1208] focus:outline-none focus:border-[#B8933F] cursor-pointer appearance-none shadow-2xs"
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

        {/* ── Main Two-Column Layout ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
          
          {/* ── Left Sidebar Filters (Desktop) ── */}
          <aside className="hidden lg:block lg:col-span-3 bg-transparent p-0 pr-2 space-y-3.5 sticky top-24">
            
            {/* Header + Reset */}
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

            {/* 1. Category Filter */}
            <div>
              <h4 className="font-montserrat text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                Categories
              </h4>
              <div className="space-y-0.5 max-h-48 overflow-y-auto pr-1">
                {availableCategories.map((cat) => {
                  const count =
                    cat === "All Categories"
                      ? baseWomenProducts.length
                      : baseWomenProducts.filter((p) => p.category === cat).length;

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

            {/* 2. Tags & Occasions Filter */}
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

            {/* 3. Price Roller Filter (₹50 – ₹15,000) */}
            <div className="border-t border-[#EAE3D5] pt-3">
              <PriceRangeSlider
                value={priceRange}
                onChange={(next) => {
                  setPriceRange(next);
                  setCurrentPage(1);
                }}
              />
            </div>

            {/* 3. Customer Ratings Filter */}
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

            {/* 4. Metal & Purity Filter */}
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

            {/* 5. Gemstone Filter */}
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

          {/* ── Right Content: Product Grid & Pagination ── */}
          <main className="lg:col-span-9 flex flex-col">
            
            {/* Top Controls Bar (Desktop) */}
            <div className="hidden lg:flex bg-transparent border-b border-[#EAE3D5] pb-2.5 mb-4 items-center justify-between gap-4">
              
              {/* Product counter */}
              <div className="text-xs text-[#767069]">
                Showing{" "}
                <span className="font-semibold text-[#1C1208]">
                  {totalProducts === 0 ? 0 : startIndex + 1}–{endIndex}
                </span>{" "}
                of <span className="font-semibold text-[#1C1208]">{totalProducts}</span> products{" "}
                <span className="text-[#B8933F] font-medium">(20 per page)</span>
              </div>

              {/* Controls on right: Sort & View Toggle */}
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                {/* Sort Dropdown */}
                <div className="relative flex items-center gap-1.5">
                  <span className="text-xs text-[#767069] hidden sm:inline">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="text-xs bg-transparent border border-[#DDD5C7] rounded-lg px-3 py-1.5 text-[#1C1208] focus:outline-none focus:border-[#B8933F] cursor-pointer"
                  >
                    <option value="featured">Featured Collection</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </div>

                {/* Grid Cols Toggle */}
                <div className="hidden sm:flex items-center gap-1.5">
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

            {/* Active Filters Badges Bar */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 mb-6 bg-white p-3.5 border border-[#EAE3D5] rounded-2xl shadow-xs">
                <span className="text-xs text-[#767069] font-medium mr-1">Active:</span>

                {selectedCategory !== "All Categories" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    {selectedCategory}
                    <button type="button" onClick={() => setSelectedCategory("All Categories")} className="cursor-pointer">
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {isPriceRangeActive(priceRange) && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    Price: {formatPriceRangeLabel(priceRange)}
                    <button type="button" onClick={() => setPriceRange(DEFAULT_PRICE_RANGE)} className="cursor-pointer">
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {minRating !== null && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    Rating: {minRating}★+
                    <button type="button" onClick={() => setMinRating(null)} className="cursor-pointer">
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {selectedMetal !== "All Metals" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    {selectedMetal}
                    <button type="button" onClick={() => setSelectedMetal("All Metals")} className="cursor-pointer">
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {selectedGemstone !== "All Gemstones" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    {selectedGemstone}
                    <button type="button" onClick={() => setSelectedGemstone("All Gemstones")} className="cursor-pointer">
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {selectedTag !== "All Tags" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-full border border-[#B8933F]/30 font-medium">
                    Tag: {selectedTag}
                    <button type="button" onClick={() => setSelectedTag("All Tags")} className="cursor-pointer">
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs text-[#C38B75] underline ml-auto hover:text-[#1C1208] cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            )}

            {/* ── Products Grid (With Skeleton Loading Effect) ── */}
            {isLoading ? (
              <ProductGridSkeleton count={gridCols === 3 ? 6 : 8} cols={gridCols} />
            ) : currentProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#EAE3D5] p-16 text-center">
                <SlidersHorizontal className="w-12 h-12 text-[#d1cbc3] mx-auto mb-3 stroke-[1.2]" />
                <h3 className="font-montserrat text-lg font-semibold text-[#1C1208] mb-1">
                  No matching jewellery found
                </h3>
                <p className="text-xs text-[#767069] mb-5">
                  Try adjusting or clearing your filters to explore more luxury designs.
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

            {/* ── Pagination: Exactly 20 products per page ── */}
            {totalPages > 1 && (
              <div className="mt-12 pt-6 border-t border-[#EAE3D5] flex flex-col sm:flex-row items-center justify-between gap-4">
                <span className="text-xs text-[#767069]">
                  Page <strong className="text-[#1C1208]">{activePage}</strong> of{" "}
                  <strong className="text-[#1C1208]">{totalPages}</strong> ({totalProducts} items, 20 per page)
                </span>

                <div className="flex items-center space-x-1.5">
                  {/* Previous Button */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage - 1)}
                    disabled={activePage <= 1}
                    aria-label="Previous Page"
                    className="px-3.5 py-2 border border-[#DDD5C7] rounded-xl bg-white text-xs uppercase font-medium text-[#1C1208] hover:border-[#B8933F] hover:text-[#B8933F] disabled:opacity-40 disabled:hover:border-[#DDD5C7] disabled:hover:text-[#1C1208] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>

                  {/* Page Numbers */}
                  {[...Array(totalPages)].map((_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        className={`w-9 h-9 flex items-center justify-center text-xs rounded-xl border transition-colors cursor-pointer ${
                          activePage === pageNum
                            ? "bg-[#B8933F] border-[#B8933F] text-white font-semibold shadow-xs"
                            : "bg-white border-[#DDD5C7] text-[#1C1208] hover:border-[#B8933F] hover:text-[#B8933F]"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  {/* Next Button */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(activePage + 1)}
                    disabled={activePage >= totalPages}
                    aria-label="Next Page"
                    className="px-3.5 py-2 border border-[#DDD5C7] rounded-xl bg-white text-xs uppercase font-medium text-[#1C1208] hover:border-[#B8933F] hover:text-[#B8933F] disabled:opacity-40 disabled:hover:border-[#DDD5C7] disabled:hover:text-[#1C1208] transition-colors flex items-center gap-1 cursor-pointer"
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

      {/* ── Mobile Filter Slide-Over Drawer ── */}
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
                  Filter Jewellery
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1 text-[#767069] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Categories */}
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

              {/* Tags & Occasion */}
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

              {/* Price Roller */}
              <div className="border-t border-[#f0ece5] pt-3">
                <PriceRangeSlider
                  value={priceRange}
                  onChange={(next) => {
                    setPriceRange(next);
                    setCurrentPage(1);
                  }}
                />
              </div>

              {/* Ratings */}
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
                      <span>{starVal}★ & above</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Metal */}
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

              {/* Gemstone */}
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
                className="flex-1 py-2.5 bg-[#B8933F] text-white text-xs uppercase font-medium rounded-xl cursor-pointer"
              >
                Apply ({totalProducts})
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2.5 border border-[#DDD5C7] text-[#1C1208] text-xs uppercase font-medium rounded-xl cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function WomenPageContent() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1360px] mx-auto px-4 py-16">
          <ProductGridSkeleton count={8} />
        </div>
      }
    >
      <WomenContentInner />
    </Suspense>
  );
}

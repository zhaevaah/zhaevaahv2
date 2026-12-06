"use client";

import React, { useState, useMemo, useEffect, useRef, Suspense } from "react";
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
} from "lucide-react";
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
import { CatalogProduct } from "../data/products";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import { fetchProducts } from "../redux/slices/productsSlice";
import { getCachedApiResponse } from "../lib/api";

const ITEMS_PER_PAGE = 20;

const CATEGORIES = [
  "All Categories",
  "Diamond Rings",
  "Solitaire Rings",
  "Necklaces & Pendants",
  "Diamond Bracelets",
  "Bangles",
  "Earrings",
  "Wedding & Bridal Sets",
  "Men's Rings",
  "Men's Bracelets & Kadas",
  "Chains & Pendants",
];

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

function ShopContentInner() {
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const allProducts = useAppSelector((state) => state.products.items);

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
  const prevFilterSigRef = useRef<string | null>(null);

  useEffect(() => {
    setIsHydrated(true);
    if (allProducts.length === 0 || !getCachedApiResponse("/products?limit=100")) {
      dispatch(fetchProducts({ limit: 100 }));
    }
  }, [dispatch, allProducts.length]);

  // Trigger skeleton loader briefly only when user changes filters, page, or sort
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
    }, 280);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedMetal, selectedGemstone, selectedTag, priceRange, minRating, sortBy, currentPage, isHydrated]);

  // Sync initial state from URL query parameters if present
  useEffect(() => {
    const cat = searchParams.get("category");
    if (cat && (CATEGORIES.includes(cat) || cat === "All Categories")) {
      setSelectedCategory(cat);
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

  const availableTags = useMemo(
    () => getAvailableFilterTags(allProducts, "all"),
    [allProducts]
  );

  // Filter logic
  const filteredProducts = useMemo(() => {
    return allProducts.filter((product) => {
      // Category filter
      if (selectedCategory !== "All Categories") {
        if (selectedCategory === "Bangles") {
          const isBangle =
            product.category === "Diamond Bracelets" ||
            product.title.toLowerCase().includes("bangle");
          if (!isBangle) return false;
        } else if (product.category !== selectedCategory) {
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
    }).sort((a, b) => {
      if (sortBy === "price-low") return a.priceNum - b.priceNum;
      if (sortBy === "price-high") return b.priceNum - a.priceNum;
      if (sortBy === "rating") return b.rating - a.rating;
      return 0; // featured/default
    });
  }, [
    allProducts,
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

  // Reset to page 1 if filter makes current page out of bounds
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
    <div className="w-full bg-[#FAF9F7] py-10 font-poppins">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Title */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-[#EAE3D5] pb-5">
            <div>
              <h1 className="font-serif-luxury text-3xl sm:text-4xl lg:text-[40px] font-bold text-[#1C1208] tracking-tight">
                Fine Jewellery Collection
              </h1>
              <p className="text-xs sm:text-sm text-[#767069] font-light mt-1">
                Explore our certified natural diamonds and 18kt hallmarked gold creations.
              </p>
            </div>
            
            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden mt-4 sm:mt-0 inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#DDD5C7] rounded-xs text-xs uppercase font-medium tracking-wider text-[#1C1208]"
            >
              <Filter className="w-4 h-4 text-[#B8933F]" />
              <span>Filters ({hasActiveFilters ? "Active" : "All"})</span>
            </button>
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
                  className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#C38B75] hover:underline font-medium"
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
                {CATEGORIES.map((cat) => {
                  const count =
                    cat === "All Categories"
                      ? allProducts.length
                      : allProducts.filter((p) => p.category === cat).length;

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setCurrentPage(1);
                      }}
                      className={`w-full flex items-center justify-between text-xs py-1 px-0 bg-transparent transition-colors ${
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

            {/* 2. Tags & Occasion Filter */}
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
                    className={`w-full flex items-center justify-between py-1 px-0 bg-transparent transition-colors ${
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
                    className={`w-full text-left text-xs py-1 px-0 bg-transparent transition-colors ${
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
                    className={`w-full text-left text-xs py-1 px-0 bg-transparent transition-colors ${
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
            
            {/* Top Controls Bar */}
            <div className="bg-transparent border-b border-[#EAE3D5] pb-2.5 mb-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              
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
              <div className="flex flex-wrap items-center gap-2 mb-6 bg-white p-3 border border-[#EAE3D5] rounded-xs">
                <span className="text-xs text-[#767069] font-medium mr-1">Active:</span>

                {selectedCategory !== "All Categories" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-xs border border-[#B8933F]/30">
                    {selectedCategory}
                    <button type="button" onClick={() => setSelectedCategory("All Categories")}>
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {isPriceRangeActive(priceRange) && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-xs border border-[#B8933F]/30">
                    Price: {formatPriceRangeLabel(priceRange)}
                    <button type="button" onClick={() => setPriceRange(DEFAULT_PRICE_RANGE)}>
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {minRating !== null && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-xs border border-[#B8933F]/30">
                    Rating: {minRating}★+
                    <button type="button" onClick={() => setMinRating(null)}>
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {selectedMetal !== "All Metals" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-xs border border-[#B8933F]/30">
                    {selectedMetal}
                    <button type="button" onClick={() => setSelectedMetal("All Metals")}>
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {selectedGemstone !== "All Gemstones" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-xs border border-[#B8933F]/30">
                    {selectedGemstone}
                    <button type="button" onClick={() => setSelectedGemstone("All Gemstones")}>
                      <X className="w-3 h-3 hover:text-black" />
                    </button>
                  </span>
                )}

                {selectedTag !== "All Tags" && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF6EE] text-[#B8933F] text-xs rounded-xs border border-[#B8933F]/30">
                    Tag: {selectedTag}
                    <button type="button" onClick={() => setSelectedTag("All Tags")}>
                      <X className="w-3 h-3 hover:text-black" />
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

            {/* ── Products Grid (With Skeleton Loading Effect) ── */}
            {isLoading ? (
              <ProductGridSkeleton count={gridCols === 3 ? 6 : 8} cols={gridCols} />
            ) : currentProducts.length === 0 ? (
              <div className="bg-white rounded-xs border border-[#EAE3D5] p-16 text-center">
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
                  className="px-6 py-2.5 bg-[#B8933F] text-white text-xs uppercase font-medium tracking-wider"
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
                    className="px-3 py-2 border border-[#DDD5C7] rounded-xs bg-white text-xs uppercase font-medium text-[#1C1208] hover:border-[#B8933F] hover:text-[#B8933F] disabled:opacity-40 disabled:hover:border-[#DDD5C7] disabled:hover:text-[#1C1208] transition-colors flex items-center gap-1"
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
                        className={`w-9 h-9 flex items-center justify-center text-xs rounded-xs border transition-colors ${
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
                    className="px-3 py-2 border border-[#DDD5C7] rounded-xs bg-white text-xs uppercase font-medium text-[#1C1208] hover:border-[#B8933F] hover:text-[#B8933F] disabled:opacity-40 disabled:hover:border-[#DDD5C7] disabled:hover:text-[#1C1208] transition-colors flex items-center gap-1"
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
                  Filter Catalog
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1 text-[#767069]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Categories */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase text-[#1C1208] mb-1.5">Category</h4>
                <div className="space-y-0.5 max-h-40 overflow-y-auto">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setCurrentPage(1);
                        setMobileFilterOpen(false);
                      }}
                      className={`block w-full text-left text-xs py-1 px-2 rounded ${
                        selectedCategory === cat ? "bg-[#FAF6EE] text-[#B8933F] font-semibold" : "text-[#6E675F]"
                      }`}
                    >
                      {cat}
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
                <h4 className="text-[11px] font-semibold uppercase text-[#1C1208] mb-1.5">Customer Rating</h4>
                <div className="space-y-0.5 text-xs text-[#6E675F]">
                  {[5, 4.5, 4.0].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => {
                        setMinRating(minRating === starVal ? null : starVal);
                        setCurrentPage(1);
                      }}
                      className={`w-full text-left py-1 px-2 rounded flex items-center justify-between ${
                        minRating === starVal ? "bg-[#FAF6EE] text-[#B8933F] font-semibold" : ""
                      }`}
                    >
                      <span>{starVal === 5 ? "5.0 Stars only" : `${starVal} Stars & above`}</span>
                      <span className="text-[#E69C24]">★</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Metal */}
              <div className="border-t border-[#f0ece5] pt-3">
                <h4 className="text-[11px] font-semibold uppercase text-[#1C1208] mb-1.5">Metal / Purity</h4>
                <div className="space-y-0.5">
                  {METALS.map((metal) => (
                    <button
                      key={metal}
                      type="button"
                      onClick={() => {
                        setSelectedMetal(metal);
                        setCurrentPage(1);
                      }}
                      className={`block w-full text-left text-xs py-1 px-2 rounded ${
                        selectedMetal === metal ? "bg-[#FAF6EE] text-[#B8933F] font-semibold" : "text-[#6E675F]"
                      }`}
                    >
                      {metal}
                    </button>
                  ))}
                </div>
              </div>

              {/* Gemstone */}
              <div className="border-t border-[#f0ece5] pt-3">
                <h4 className="text-[11px] font-semibold uppercase text-[#1C1208] mb-1.5">Gemstone</h4>
                <div className="space-y-0.5">
                  {GEMSTONES.map((gem) => (
                    <button
                      key={gem}
                      type="button"
                      onClick={() => {
                        setSelectedGemstone(gem);
                        setCurrentPage(1);
                      }}
                      className={`block w-full text-left text-xs py-1 px-2 rounded ${
                        selectedGemstone === gem ? "bg-[#FAF6EE] text-[#B8933F] font-semibold" : "text-[#6E675F]"
                      }`}
                    >
                      {gem}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EAE3D5] space-y-2 mt-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-2.5 bg-[#B8933F] text-white text-xs uppercase font-medium tracking-wider"
              >
                Apply Filters
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="w-full py-2 text-xs text-[#C38B75] uppercase tracking-wider"
                >
                  Reset All Filters
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function ShopPageContent() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1360px] mx-auto px-4 py-24 text-center">
          <div className="inline-block w-8 h-8 border-2 border-[#B8933F] border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-xs uppercase tracking-widest text-[#767069]">
            Loading ZHAEVAAH Luxury Collection...
          </p>
        </div>
      }
    >
      <ShopContentInner />
    </Suspense>
  );
}

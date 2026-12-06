"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, Truck, RotateCcw, LogIn } from "lucide-react";
import { DetailedProduct } from "../data/products";
import { apiGetProductReviews, apiCreateProductReview } from "../lib/api";
import { useStore } from "../context/StoreContext";

interface ProductReview {
  id: string;
  userName: string;
  userAvatar?: string | null;
  rating: number;
  comment: string;
  verifiedPurchase?: boolean;
  createdAt?: string;
}

interface ProductTabsProps {
  product?: DetailedProduct | null;
}

export default function ProductTabs({ product }: ProductTabsProps) {
  const { isLoggedIn, user, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<"desc" | "info" | "reviews" | "shipping">("desc");
  const [productData, setProductData] = useState<any>(product || {});

  const initialReviews: ProductReview[] = Array.isArray((product as any)?.reviews)
    ? (product as any).reviews
    : [];

  const [reviewsList, setReviewsList] = useState<ProductReview[]>(initialReviews);
  const [reviewCount, setReviewCount] = useState<number>(
    initialReviews.length || (product?.reviewsCount ?? 0)
  );
  const [averageRating, setAverageRating] = useState<number>(
    initialReviews.length > 0 ? (product?.rating ?? 0) : 0
  );
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  // Inline Write A Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerRating, setReviewerRating] = useState(5);
  const [reviewerComment, setReviewerComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (user?.name && !reviewerName) {
      setReviewerName(user.name);
    }
  }, [user?.name, reviewerName]);

  useEffect(() => {
    const handleOpenReviewsTab = () => {
      setActiveTab("reviews");
    };
    window.addEventListener("zhaevaah-open-reviews-tab", handleOpenReviewsTab);
    return () => window.removeEventListener("zhaevaah-open-reviews-tab", handleOpenReviewsTab);
  }, []);

  useEffect(() => {
    if (!product) return;
    try {
      const idKey = `zhaevaah_product_override_${product.id}`;
      const slugKey = product.slug ? `zhaevaah_product_override_${product.slug}` : "";
      const saved = localStorage.getItem(idKey) || (slugKey ? localStorage.getItem(slugKey) : null);
      if (saved) {
        const parsed = JSON.parse(saved);
        const hasDummy =
          parsed.primaryImage?.includes("/images/product_") ||
          parsed.primaryImage?.includes("ZhaevaahHero");
        if (hasDummy) {
          localStorage.removeItem(idKey);
          if (slugKey) localStorage.removeItem(slugKey);
        } else {
          // Never override live backend review metrics with local cache
          const { reviewsCount: _rc, rating: _r, ...rest } = parsed;
          setProductData((prev: any) => ({ ...prev, ...rest }));
        }
      }
    } catch {}
  }, [product?.id, product?.slug]);

  const fetchReviews = useCallback(async () => {
    if (!product) return;
    const key = (product as any).slug || product.id;
    try {
      setIsLoadingReviews(true);
      const res = await apiGetProductReviews(key);
      if (res?.success) {
        const fetched: ProductReview[] = Array.isArray(res.reviews) ? res.reviews : [];
        setReviewsList(fetched);
        setReviewCount(typeof res.reviewsCount === "number" ? res.reviewsCount : fetched.length);
        setAverageRating(typeof res.rating === "number" ? res.rating : 0);
      }
    } catch {
    } finally {
      setIsLoadingReviews(false);
    }
  }, [product?.id, (product as any)?.slug]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  if (!product) return null;

  const p = { ...product, ...productData };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError("");
    if (!isLoggedIn || !user) {
      setReviewError("Please sign in to write a review.");
      showToast("Please sign in to write a review.");
      return;
    }
    const finalName = reviewerName.trim() || user.name?.trim() || "";
    if (!finalName || !reviewerComment.trim()) {
      setReviewError("Please enter your name and review comment.");
      return;
    }

    const key = (product as any).slug || product.id;
    try {
      setSubmittingReview(true);
      const res = await apiCreateProductReview(key, {
        userName: finalName,
        rating: reviewerRating,
        comment: reviewerComment.trim(),
      });
      if (res?.success) {
        const updatedReviews: ProductReview[] = Array.isArray(res.reviews) ? res.reviews : [];
        setReviewsList(updatedReviews);
        setReviewCount(typeof res.reviewsCount === "number" ? res.reviewsCount : updatedReviews.length);
        setAverageRating(typeof res.rating === "number" ? res.rating : reviewerRating);
        setReviewerRating(5);
        setReviewerComment("");
        setShowReviewForm(false);
        showToast("Thank you! Your review has been published.");
        window.dispatchEvent(new Event("zhaevaah-reviews-updated"));
      } else {
        setReviewError(res?.message || "Failed to submit review.");
      }
    } catch (err: any) {
      setReviewError(err?.message || "Failed to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const hallmarkHighlights: string[] = p.hallmarkHighlights?.length
    ? p.hallmarkHighlights
    : [
        "100% BIS Hallmarked Pure Gold & IGI Certified Natural Diamonds",
        "Complimentary Royal Heirloom Velvet Gift Box & Certificate",
        "Artisanal Prong Setting Crafted by Master Indian Goldsmiths",
        "Armored Insured Doorstep Delivery & 15-Day Free Returns",
      ];

  const specifications: { label: string; value: string }[] = p.specifications?.length
    ? p.specifications
    : product.specifications || [];

  return (
    <section
      id="product-tabs"
      className="w-full bg-[#FAF9F7] border-y border-[#EAE3D5]/80 py-10 sm:py-12 lg:py-16 font-poppins scroll-mt-20"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Tab Headers (Always visible & tappable on small screens) */}
        <div className="border-b border-[#EAE3D5] mb-6 sm:mb-10 md:mb-12">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-6 md:gap-10 px-1 sm:px-0">
            {[
              { id: "desc", fullLabel: "Description", shortLabel: "Description" },
              { id: "info", fullLabel: "Additional Information", shortLabel: "Specifications" },
              { id: "reviews", fullLabel: `Reviews (${reviewCount})`, shortLabel: `Reviews (${reviewCount})` },
              { id: "shipping", fullLabel: "Shipping & Return", shortLabel: "Shipping" },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`pb-3 pt-1 text-[11px] sm:text-xs md:text-sm uppercase tracking-wider font-semibold transition-all whitespace-nowrap border-b-2 -mb-px flex-shrink-0 cursor-pointer ${
                    isActive
                      ? "text-[#B8933F] border-[#B8933F]"
                      : "text-[#767069] border-transparent hover:text-[#1C1208] hover:border-[#D6CEC1]"
                  }`}
                >
                  <span className="inline sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.fullLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Description */}
        {activeTab === "desc" && (
          <div className="space-y-8 animate-fadeIn">
            <div className="max-w-4xl mx-auto space-y-4 text-xs sm:text-[13.5px] text-[#6E675F] leading-relaxed font-light">
              <h3 className="font-montserrat text-lg sm:text-xl font-semibold text-[#1C1208] mb-3">
                {p.aboutTitle || "About this item"}
              </h3>
              {p.aboutItem ? (
                <div className="whitespace-pre-line leading-relaxed space-y-3">
                  {p.aboutItem}
                </div>
              ) : (
                <>
                  <p>
                    {p.description || "Indulge in the allure of timeless elegance with our Diamond & Gemstone Ring Collection. Whether worn as a symbol of love, a celebration of achievements, or simply as a daily indulgence, this handcrafted piece is a testament to enduring beauty and refined style."}
                  </p>
                  <p>
                    {p.secondaryDescription || "Your ZHAEVAAH jewelry arrives in an elegant royal gift box, making it a perfect gift for a loved one or a treasured addition to your own heirloom collection. Each piece is accompanied by a certificate of authenticity, guaranteeing the quality of the diamonds and hallmarked gold."}
                  </p>
                </>
              )}

              {/* Luxury Hallmark Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                {hallmarkHighlights.map((highlight, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 p-2 bg-white rounded-xs border border-[#EAE3D5]">
                    <Image
                      src="/favicon-32x32.png"
                      alt="•"
                      width={16}
                      height={16}
                      className="w-4 h-4 object-contain flex-shrink-0"
                    />
                    <span className="text-xs text-[#2c2621] font-medium">{highlight}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Feature Banner (Only shown when configured with an image) */}
            {p.spotlightImage && (
              <div className="pt-8">
                <div className="bg-white rounded-xs border border-[#EAE3D5] p-6 sm:p-10 text-center overflow-hidden">
                  {p.spotlightTitle && (
                    <h3 className="font-montserrat text-2xl sm:text-3xl lg:text-[36px] font-normal text-[#1C1208] tracking-tight mb-8">
                      {p.spotlightTitle}
                    </h3>
                  )}
                  <div className="relative w-full aspect-[21/9] max-h-[360px] mx-auto">
                    <Image
                      src={p.spotlightImage}
                      alt={p.spotlightTitle || p.title || "Collection Spotlight"}
                      fill
                      sizes="(max-width: 768px) 100vw, 800px"
                      className="object-contain"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Additional information */}
        {activeTab === "info" && (
          <div className="max-w-3xl mx-auto animate-fadeIn">
            <h3 className="font-montserrat text-lg font-semibold text-[#1C1208] mb-4">
              {p.specificationsTitle || "Specifications & Metallurgy"}
            </h3>
            <div className="border border-[#EAE3D5] rounded-xl overflow-hidden divide-y divide-[#EAE3D5] text-xs">
              {specifications.map((spec, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-3 py-3 px-4 bg-white even:bg-[#FAF8F5]">
                  <span className="font-medium text-[#1C1208]">{spec.label}</span>
                  <span className="sm:col-span-2 text-[#6E675F]">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Reviews */}
        {activeTab === "reviews" && (
          <div className="max-w-3xl mx-auto animate-fadeIn space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAE3D5] pb-4">
              <div>
                <h3 className="font-montserrat text-lg font-semibold text-[#1C1208]">
                  Customer Reviews ({reviewCount})
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex text-[#E69C24]">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          reviewCount > 0 && i < Math.floor(averageRating)
                            ? "fill-[#E69C24]"
                            : "stroke-[1.6]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-[#767069]">
                    {reviewCount > 0
                      ? `${averageRating.toFixed(1)} out of 5 based on ${reviewCount} customer ${reviewCount === 1 ? "review" : "reviews"}`
                      : "No reviews yet"}
                  </span>
                </div>
              </div>
              {isLoggedIn && user ? (
                <button
                  type="button"
                  onClick={() => setShowReviewForm((prev) => !prev)}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 border border-[#B8933F] text-[#B8933F] hover:bg-[#B8933F] hover:text-white text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer text-center"
                >
                  {showReviewForm ? "Cancel" : "Write A Review"}
                </button>
              ) : (
                <Link
                  href="/auth"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 border border-[#B8933F] text-[#B8933F] hover:bg-[#B8933F] hover:text-white text-xs uppercase tracking-wider font-semibold transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Log In to Write Review</span>
                </Link>
              )}
            </div>

            {showReviewForm && isLoggedIn && user && (
              <form
                onSubmit={handleSubmitReview}
                className="p-4 sm:p-5 bg-white border border-[#EAE3D5] rounded-xs space-y-4 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs border border-[#DDD5C7] rounded-xs bg-[#FAF9F7] focus:outline-none focus:border-[#B8933F]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                      Rating
                    </label>
                    <div className="flex items-center gap-2 sm:gap-1.5 py-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewerRating(star)}
                          className="p-1.5 sm:p-0.5 cursor-pointer touch-manipulation"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={`w-6 h-6 sm:w-5 sm:h-5 text-[#E69C24] ${
                              star <= reviewerRating ? "fill-[#E69C24]" : "stroke-[1.6]"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#1C1208] mb-1.5">
                    Your Review
                  </label>
                  <textarea
                    rows={3}
                    value={reviewerComment}
                    onChange={(e) => setReviewerComment(e.target.value)}
                    placeholder="Share your experience with this jewellery piece..."
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs border border-[#DDD5C7] rounded-xs bg-[#FAF9F7] focus:outline-none focus:border-[#B8933F]"
                    required
                  />
                </div>

                {reviewError && (
                  <p className="text-red-600 text-xs">{reviewError}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full sm:w-auto px-5 py-3 sm:py-2.5 bg-[#B8933F] hover:bg-[#9E792B] disabled:opacity-50 text-white text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                >
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            )}

            {isLoadingReviews && reviewsList.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#767069]">
                Loading reviews...
              </div>
            ) : reviewsList.length === 0 ? (
              <div className="p-8 bg-white border border-[#EAE3D5] rounded-xs text-center text-xs text-[#767069]">
                There are no reviews for this product yet. Be the first to write one.
              </div>
            ) : (
              <div className="space-y-4">
                {reviewsList.map((rev) => (
                  <div key={rev.id} className="p-4 bg-white border border-[#EAE3D5] rounded-xs">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#1C1208]">
                          {rev.userName}
                        </span>
                        {rev.verifiedPurchase && (
                          <span className="text-[10px] bg-[#E8F5E9] text-[#2E7D32] px-1.5 py-0.5 rounded">
                            Verified Buyer
                          </span>
                        )}
                      </div>
                      {rev.createdAt && (
                        <span className="text-[11px] text-[#888]">
                          {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                    <div className="flex text-[#E69C24] mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${
                            i < Math.round(rev.rating || 0) ? "fill-[#E69C24]" : "stroke-[1.6]"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-[#6E675F]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Shipping & Return */}
        {activeTab === "shipping" && (
          <div className="max-w-3xl mx-auto animate-fadeIn space-y-6 text-xs text-[#6E675F] leading-relaxed">
            <h3 className="font-montserrat text-lg font-semibold text-[#1C1208] mb-2">
              {p.shippingTitle || "Complimentary Insured Shipping & Return Policy"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-[#FAF8F5] border border-[#EAE3D5] rounded-xs space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1208]">
                  <Truck className="w-4 h-4 text-[#B8933F]" />
                  <span>{p.deliveryTitle || "Doorstep Delivery Across India"}</span>
                </div>
                <p>
                  {p.deliveryText || "Every ZHAEVAAH order is dispatched via armored tamper-evident courier with full transit insurance. Expected delivery within 3 to 5 business days."}
                </p>
              </div>

              <div className="p-4 bg-[#FAF8F5] border border-[#EAE3D5] rounded-xs space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1208]">
                  <RotateCcw className="w-4 h-4 text-[#B8933F]" />
                  <span>{p.returnTitle || "15-Day Hassle-Free Returns"}</span>
                </div>
                <p>
                  {p.returnText || "We offer a 15-day 100% money-back guarantee with complimentary return pickup if you are not fully enchanted with your jewellery."}
                </p>
              </div>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}


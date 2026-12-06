"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Image from "next/image";
import {
  Star,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
} from "lucide-react";
import { apiGetTestimonials, getCachedApiResponse, invalidateApiCache } from "../lib/api";

export interface CustomerStory {
  id: number | string;
  headline: string;
  quote: string;
  name: string;
  role: string;
  avatar?: string;
  mediaType?: "image" | "video" | string;
  mediaImage: string;
  videoUrl?: string;
  rating?: number;
}

export default function ClientReviews() {
  const [stories, setStories] = useState<CustomerStory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const total = Math.max(1, stories.length);
  const [virtualIndex, setVirtualIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isInViewport, setIsInViewport] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsInViewport(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => setIsInViewport(entry.isIntersecting),
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [isLoading, stories.length]);

  // Load live testimonials directly from backend database (using session cache until reload)
  const loadTestimonials = useCallback(async () => {
    try {
      localStorage.removeItem("zhaevaah_custom_testimonials");
    } catch {}

    try {
      const cached = getCachedApiResponse("/testimonials");
      const res = cached || (await apiGetTestimonials());
      if (res?.success && Array.isArray(res.testimonials)) {
        const mapped: CustomerStory[] = res.testimonials.map((t: any, idx: number) => ({
          id: t.id || idx + 1,
          name: t.name || "Patron",
          role: t.role || "Patron",
          avatar: t.avatar || "",
          headline: t.headline || "",
          quote: t.quote || "",
          rating: t.rating || 5,
          mediaType: t.mediaType || (t.videoUrl ? "video" : "image"),
          mediaImage: t.mediaImage || "",
          videoUrl: t.videoUrl || "",
        }));
        setStories(mapped);
      } else {
        setStories([]);
      }
    } catch (err) {
      console.warn("[ClientReviews] Failed to fetch testimonials from backend:", err);
      setStories([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTestimonials();
    const handleRefresh = () => {
      invalidateApiCache("/testimonials");
      loadTestimonials();
    };
    window.addEventListener("zhaevaah-testimonials-updated", handleRefresh);
    return () => {
      window.removeEventListener("zhaevaah-testimonials-updated", handleRefresh);
    };
  }, [loadTestimonials]);

  // Guarantee enough base slots for 5-card coverflow + seamless circular loop
  const cycleStories = useMemo(() => {
    if (stories.length === 0) return [];
    if (stories.length >= 4) return stories;
    const repeated: CustomerStory[] = [];
    while (repeated.length < 4) {
      repeated.push(...stories);
    }
    return repeated;
  }, [stories]);

  const cycleTotal = Math.max(1, cycleStories.length);

  // Tripled list allows seamless circular sliding without wrap-around teleportation artifacts
  const tripledStories = useMemo(() => {
    if (cycleStories.length === 0) return [];
    return [
      ...cycleStories.map((s, idx) => ({ ...s, cloneKey: `prev-${s.id || idx}-${idx}` })),
      ...cycleStories.map((s, idx) => ({ ...s, cloneKey: `main-${s.id || idx}-${idx}` })),
      ...cycleStories.map((s, idx) => ({ ...s, cloneKey: `next-${s.id || idx}-${idx}` })),
    ];
  }, [cycleStories]);

  useEffect(() => {
    setVirtualIndex(cycleStories.length);
  }, [cycleStories.length]);

  // Mobile Touch Swipe Handlers
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diffX = touchStartX.current - touchEndX.current;
    if (diffX > 45) {
      nextSlide();
    } else if (diffX < -45) {
      prevSlide();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const autoPlayRef = useRef<NodeJS.Timeout | null>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  const activeStoryIndex = ((virtualIndex % total) + total) % total;

  const nextSlide = useCallback(() => {
    setIsTransitioning(true);
    setVirtualIndex((prev) => prev + 1);
  }, []);

  const prevSlide = useCallback(() => {
    setIsTransitioning(true);
    setVirtualIndex((prev) => prev - 1);
  }, []);

  const goToCard = (diff: number) => {
    if (diff === 0) return;
    setIsTransitioning(true);
    setVirtualIndex((prev) => prev + diff);
  };

  // Seamless invisible boundary normalization: keeps virtualIndex in [cycleTotal..cycleTotal*2-1]
  useEffect(() => {
    if (cycleTotal <= 0 || cycleStories.length === 0) return;
    if (virtualIndex >= cycleTotal * 2 || virtualIndex < cycleTotal) {
      const timer = setTimeout(() => {
        setIsTransitioning(false);
        const normalized = (((virtualIndex % cycleTotal) + cycleTotal) % cycleTotal) + cycleTotal;
        setVirtualIndex(normalized);

        // Re-enable smooth transition for subsequent user or auto actions
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setIsTransitioning(true);
          });
        });
      }, 720); // triggers right after 700ms slide animation finishes

      return () => clearTimeout(timer);
    }
  }, [virtualIndex, cycleTotal, cycleStories.length]);

  // Continuous auto-scroll every 4.5 seconds (paused when off-screen or hovered)
  useEffect(() => {
    if (isPaused || !isInViewport) {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
      return;
    }

    autoPlayRef.current = setInterval(() => {
      nextSlide();
    }, 4500);

    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, [isPaused, isInViewport, nextSlide]);

  // Video autoplay management: play active center card only when section is visible
  useEffect(() => {
    videoRefs.current.forEach((v, idx) => {
      if (!v) return;
      if (idx === virtualIndex && isInViewport) {
        if (v.paused) {
          const playPromise = v.play();
          if (playPromise !== undefined) {
            playPromise.catch(() => {
              v.muted = true;
              v.play().catch(() => {});
            });
          }
        }
      } else {
        if (!v.paused) {
          v.pause();
        }
      }
    });
  }, [virtualIndex, isInViewport]);

  if (isLoading) {
    return (
      <section
        id="reviews"
        aria-label="Customer Reviews and Stories"
        className="relative w-full pt-12 sm:pt-16 md:pt-20 pb-14 sm:pb-18 md:pb-22 lg:pb-26 overflow-hidden bg-[#FAF9F7] border-t border-b border-[#EAE3D5]/80 text-[#1C1208] select-none"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 px-2">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-[42px] font-bold tracking-tight text-[#1C1208] leading-tight font-serif-luxury">
              Customer Diaries — Real Customer Stories
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#767069] font-light max-w-lg mx-auto">
              Timeless moments, verified experiences, and handcrafted elegance celebrated by our patrons.
            </p>
          </div>
          <div className="max-w-[920px] h-[480px] mx-auto rounded-[28px] sm:rounded-[36px] bg-white border border-[#EAE3D5] skeleton-shimmer" />
        </div>
      </section>
    );
  }

  if (stories.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      id="reviews"
      aria-label="Customer Reviews and Stories"
      className="relative w-full pt-12 sm:pt-16 md:pt-20 pb-14 sm:pb-18 md:pb-22 lg:pb-26 overflow-hidden bg-[#FAF9F7] border-t border-b border-[#EAE3D5]/80 text-[#1C1208] select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── Section Header (Simple & Clean) ── */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 px-2">
       
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-[42px] font-bold tracking-tight text-[#1C1208] leading-tight font-serif-luxury">
            Customer Diaries — Real Customer Stories
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#767069] font-light max-w-lg mx-auto">
            Timeless moments, verified experiences, and handcrafted elegance celebrated by our patrons.
          </p>
        </div>

        {/* ── Fluid Coverflow Stage with Floating Arrows & Mobile Touch Swipe ── */}
        <div
          className="relative w-full py-4 flex items-center justify-center min-h-[500px] sm:min-h-[500px] md:min-h-[540px] overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          
          {/* Subtle Horizontal Connecting Guideline (Desktop Only) */}
          <div className="hidden md:block absolute top-1/2 left-4 right-4 h-[1.5px] bg-[#EAE3D5] -translate-y-1/2 pointer-events-none z-0" />

          {/* ── Left Floating Arrow Button (Desktop Only) ── */}
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous customer story"
            className="hidden sm:flex absolute left-2 sm:left-4 md:left-6 lg:left-8 top-1/2 -translate-y-1/2 z-40 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/95 hover:bg-white text-[#1C1208] border border-[#DDD5C7] shadow-xl hover:shadow-2xl items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer hover:border-[#B8933F]"
          >
            <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* ── Right Floating Arrow Button (Desktop Only) ── */}
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next customer story"
            className="hidden sm:flex absolute right-2 sm:right-4 md:right-6 lg:right-8 top-1/2 -translate-y-1/2 z-40 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/95 hover:bg-white text-[#1C1208] border border-[#DDD5C7] shadow-xl hover:shadow-2xl items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer hover:border-[#B8933F]"
          >
            <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          {/* ── Carousel Track: Continuous unidirectional gliding without teleport jumps ── */}
          <div className="relative w-full flex items-center justify-center h-full">
            {tripledStories.map((story, idx) => {
              const diff = idx - virtualIndex;
              const absDiff = Math.abs(diff);

              // Render active center card, 2 cards on left, 2 cards on right, and buffer cards
              if (absDiff > 3) return null;

              const isCenter = diff === 0;

              // Compute smooth metrics
              let width = "135px";
              let height = "310px";
              let translateX = 0;
              let scale = 0.78;
              let opacity = 0;
              let zIndex = 5;
              let pointerEvents: "auto" | "none" = "none";

              if (diff === 0) {
                // Center active card
                width = "min(92vw, 920px)";
                height = "480px";
                translateX = 0;
                scale = 1;
                opacity = 1;
                zIndex = 30;
                pointerEvents = "auto";
              } else if (diff === -1) {
                // Left pill 1
                width = "180px";
                height = "375px";
                translateX = -470;
                scale = 0.92;
                opacity = 0.8;
                zIndex = 20;
                pointerEvents = "auto";
              } else if (diff === 1) {
                // Right pill 1
                width = "180px";
                height = "375px";
                translateX = 470;
                scale = 0.92;
                opacity = 0.8;
                zIndex = 20;
                pointerEvents = "auto";
              } else if (diff === -2) {
                // Far left pill 2
                width = "135px";
                height = "310px";
                translateX = -610;
                scale = 0.78;
                opacity = 0.45;
                zIndex = 10;
                pointerEvents = "auto";
              } else if (diff === 2) {
                // Far right pill 2
                width = "135px";
                height = "310px";
                translateX = 610;
                scale = 0.78;
                opacity = 0.45;
                zIndex = 10;
                pointerEvents = "auto";
              } else if (diff === -3) {
                // Off-screen left buffer
                width = "100px";
                height = "260px";
                translateX = -750;
                scale = 0.6;
                opacity = 0;
                zIndex = 1;
                pointerEvents = "none";
              } else if (diff === 3) {
                // Off-screen right buffer
                width = "100px";
                height = "260px";
                translateX = 750;
                scale = 0.6;
                opacity = 0;
                zIndex = 1;
                pointerEvents = "none";
              }

              // Card inner width distribution:
              // Side card: media fills 100%, text is 0px
              // Center card: media is 390px, text is calc(100% - 390px)
              const mediaWidth = isCenter
                ? "min(390px, 44%)"
                : absDiff === 1
                ? "180px"
                : "135px";

              return (
                <div
                  key={story.cloneKey}
                  onClick={() => goToCard(diff)}
                  style={{
                    zIndex,
                    transform: `translate(calc(-50% + ${translateX}px), -50%) scale(${scale})`,
                    opacity,
                    pointerEvents,
                    width,
                    height,
                  }}
                  className={`absolute top-1/2 left-1/2 rounded-[28px] sm:rounded-[36px] bg-white border border-[#EAE3D5] shadow-none sm:shadow-2xl overflow-hidden cursor-pointer ${
                    diff !== 0 ? "hidden sm:block" : "block"
                  } ${
                    isTransitioning
                      ? "transition-[transform,opacity,width,height] duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
                      : "transition-none"
                  }`}
                >
                  <div className="relative w-full h-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between overflow-hidden">
                    
                    {/* ── Media/Video Area: Top on mobile, right on desktop ── */}
                    <div
                      style={{
                        width: isCenter ? undefined : mediaWidth,
                      }}
                      className={`relative w-full h-[210px] sm:h-full sm:order-2 shrink-0 overflow-hidden bg-slate-900 rounded-t-[26px] sm:rounded-t-none sm:rounded-[28px] sm:m-3 ${
                        isCenter ? "sm:w-[42%]" : ""
                      } ${
                        isTransitioning
                          ? "transition-[width,margin] duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
                          : "transition-none"
                      }`}
                    >
                      {/* Mount <video> ONLY on the active center card when visible; side cards render lightweight posters */}
                      {story.videoUrl && isCenter && isInViewport ? (
                        <video
                          ref={(el) => {
                            videoRefs.current[idx] = el;
                          }}
                          src={story.videoUrl}
                          poster={story.mediaImage && !story.mediaImage.includes("/images/bracelet_") ? story.mediaImage : undefined}
                          preload="metadata"
                          muted={isMuted}
                          loop
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Image
                          src={
                            story.mediaImage && !story.mediaImage.includes("/images/bracelet_") && !story.mediaImage.includes("/images/auth_model_")
                              ? story.mediaImage
                              : "/images/collection.webp"
                          }
                          alt={story.name}
                          fill
                          loading="lazy"
                          sizes={isCenter ? "400px" : "180px"}
                          className="object-cover object-center"
                        />
                      )}

                      {/* Subtle hover shading & patron name label on side cards */}
                      {!isCenter && (
                        <div className="absolute inset-0 bg-black/25 hover:bg-black/10 transition-colors flex items-end justify-center p-2.5">
                          <div className="bg-black/65 backdrop-blur-xs py-1 px-2.5 rounded-md max-w-full text-center">
                            <p className="text-[10px] sm:text-[11px] font-semibold text-white truncate">
                              {story.name}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Sound Toggle Button (Center card only) */}
                      {isCenter && story.videoUrl && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsMuted(!isMuted);
                          }}
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-md text-white flex items-center justify-center transition-all z-20 cursor-pointer shadow-md"
                          title={isMuted ? "Unmute audio" : "Mute audio"}
                          aria-label={isMuted ? "Unmute audio" : "Mute audio"}
                        >
                          {isMuted ? (
                            <VolumeX className="w-4 h-4 text-white" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-[#E6C673]" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* ── Content Area: Bottom on mobile, left on desktop ── */}
                    <div
                      className={`w-full sm:order-1 sm:w-[58%] flex-1 flex flex-col justify-between overflow-hidden min-w-0 ${
                        isCenter
                          ? "p-4 sm:p-7 md:p-8 lg:p-10 pointer-events-auto"
                          : "p-0 pointer-events-none hidden sm:flex"
                      }`}
                    >
                      <div className="w-full max-w-full min-w-0">
                        {/* 5 Stars */}
                        <div className="flex items-center gap-1 text-[#E69C24] mb-1.5 sm:mb-3">
                          {[...Array(story.rating || 5)].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-[#E69C24]" />
                          ))}
                        </div>

                        {/* Bold Headline */}
                        <h3 className="font-montserrat text-sm sm:text-xl lg:text-[23px] font-bold text-[#1C1208] leading-tight line-clamp-2">
                          {story.headline}
                        </h3>

                        {/* Patron Quote */}
                        <p className="font-serif-luxury text-xs sm:text-sm lg:text-base text-[#3D352E] italic leading-relaxed sm:leading-loose mt-1.5 sm:mt-3 line-clamp-3 sm:line-clamp-4">
                          &ldquo;{story.quote}&rdquo;
                        </p>
                      </div>

                      {/* Author Info Chip (Initial Letter Avatar Only) */}
                      <div className="w-full pt-2 sm:pt-3">
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full bg-[#FAF9F7] border border-[#EAE3D5] text-[11px] sm:text-xs max-w-full">
                          <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#9E7B2F] via-[#B8933F] to-[#E6C673] text-white text-[10px] font-bold flex items-center justify-center shrink-0 uppercase">
                            {(story.name?.trim().charAt(0) || "Z").toUpperCase()}
                          </div>
                          <span className="font-semibold text-[#1C1208] truncate">
                            {story.name}
                          </span>
                          <span className="text-[#8C827A]">•</span>
                          <span className="text-[#767069] text-[10px] sm:text-[11px] truncate">
                            {story.role}
                          </span>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Mobile Navigation Controls (Below Card) ── */}
        <div className="flex sm:hidden items-center justify-center gap-3.5 mt-5">
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous customer story"
            className="w-9 h-9 rounded-full bg-white text-[#1C1208] border border-[#DDD5C7] shadow-sm flex items-center justify-center active:scale-95 transition-all"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Dots Indicator */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#DDD5C7] rounded-full shadow-xs">
            {stories.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  const targetDiff = i - activeStoryIndex;
                  goToCard(targetDiff);
                }}
                className={`transition-all duration-300 rounded-full ${
                  i === activeStoryIndex
                    ? "w-4 h-1.5 bg-[#B8933F]"
                    : "w-1.5 h-1.5 bg-[#DDD5C7]"
                }`}
                aria-label={`Story ${i + 1}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next customer story"
            className="w-9 h-9 rounded-full bg-white text-[#1C1208] border border-[#DDD5C7] shadow-sm flex items-center justify-center active:scale-95 transition-all"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

      </div>
    </section>
  );
}

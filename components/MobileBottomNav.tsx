"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Home, Sparkles, Shield, Tag, User, LogIn, Gift } from "lucide-react";
import { GirlIcon, MaleIcon } from "./icons/GenderIcons";
import { useStore } from "../context/StoreContext";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { user, isLoggedIn } = useStore();

  const [isVisible, setIsVisible] = useState(true);
  const [giftsOpen, setGiftsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const lastScrollY = useRef(0);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Always show near the very top of the page
      if (currentScrollY < 60) {
        setIsVisible(true);
        lastScrollY.current = currentScrollY;
        return;
      }

      // Scrolling DOWN by > 8px: hide smoothly
      if (currentScrollY > lastScrollY.current + 8) {
        setIsVisible(false);
        setGiftsOpen(false);
      }
      // Scrolling UP by > 8px: reveal smoothly
      else if (currentScrollY < lastScrollY.current - 8) {
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setGiftsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!giftsOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setGiftsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [giftsOpen]);

  const isHomeActive = pathname === "/" || pathname === "";
  const isWomenActive = pathname.startsWith("/women");
  const isMenActive = pathname.startsWith("/men");
  const isGiftsActive = pathname.startsWith("/gifts");
  const isForHerActive = pathname.startsWith("/gifts/for-her");
  const isForHimActive = pathname.startsWith("/gifts/for-him");
  const isDealsActive = pathname.includes("deals") || pathname.includes("Top%20Deals");
  const isProfileActive = pathname === "/profile" || pathname === "/auth";

  return (
    <nav
      ref={navRef}
      aria-label="Mobile Bottom Navigation"
      className={`fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[96%] max-w-[460px] bg-white/95 backdrop-blur-md border border-[#EAE3D5] shadow-[0_12px_32px_-4px_rgba(28,18,8,0.18)] rounded-full px-2 py-1.5 flex items-center justify-between lg:hidden transition-all duration-300 ease-in-out ${
        isVisible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-24 opacity-0 pointer-events-none"
      }`}
    >
      {/* Gifts Dropdown Popover for Small Screens */}
      {giftsOpen && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 bg-white/98 backdrop-blur-md border border-[#EAE3D5] shadow-xl rounded-2xl py-2 overflow-hidden z-50">
          <Link
            href="/gifts/for-her"
            onClick={() => setGiftsOpen(false)}
            className={`flex items-center gap-3 px-4 py-2.5 text-xs transition-colors ${
              isForHerActive
                ? "bg-[#FAF6EE] text-[#B8933F]"
                : "text-[#1c1208] hover:bg-[#FAF6EE] hover:text-[#B8933F]"
            }`}
          >
            <GirlIcon className="w-4 h-4 text-[#B8933F] shrink-0" />
            <div>
              <span className="font-semibold tracking-wide uppercase block">For Her</span>
              <span className="text-[10px] text-[#767069]">Gift For Her Jewellery</span>
            </div>
          </Link>

          <div className="border-t border-[#f0ece5] mx-3" />

          <Link
            href="/gifts/for-him"
            onClick={() => setGiftsOpen(false)}
            className={`flex items-center gap-3 px-4 py-2.5 text-xs transition-colors ${
              isForHimActive
                ? "bg-[#FAF6EE] text-[#B8933F]"
                : "text-[#1c1208] hover:bg-[#FAF6EE] hover:text-[#B8933F]"
            }`}
          >
            <MaleIcon className="w-4 h-4 text-[#B8933F] shrink-0" />
            <div>
              <span className="font-semibold tracking-wide uppercase block">For Him</span>
              <span className="text-[10px] text-[#767069]">Gift For Him Jewellery</span>
            </div>
          </Link>
        </div>
      )}

      {/* 1. HOME */}
      <Link
        href="/"
        className={`flex flex-col items-center justify-center py-1 px-1.5 sm:px-2.5 rounded-full transition-colors ${
          isHomeActive
            ? "text-[#B8933F] font-semibold"
            : "text-[#6E675F] hover:text-[#B8933F]"
        }`}
      >
        <Home className={`w-4.5 h-4.5 ${isHomeActive ? "stroke-[2.2]" : "stroke-[1.7]"}`} />
        <span className="text-[8.5px] sm:text-[9px] tracking-wider uppercase mt-0.5 font-medium">
          Home
        </span>
      </Link>

      {/* 2. WOMEN */}
      <Link
        href="/women"
        className={`flex flex-col items-center justify-center py-1 px-1.5 sm:px-2.5 rounded-full transition-colors ${
          isWomenActive
            ? "text-[#B8933F] font-semibold"
            : "text-[#6E675F] hover:text-[#B8933F]"
        }`}
      >
        <GirlIcon
          className={`w-4.5 h-4.5 ${isWomenActive ? "text-[#B8933F]" : "text-[#6E675F]"}`}
          strokeWidth={isWomenActive ? 2.1 : 1.7}
        />
        <span className="text-[8.5px] sm:text-[9px] tracking-wider uppercase mt-0.5 font-medium">
          Women
        </span>
      </Link>

      {/* 3. MEN */}
      <Link
        href="/men"
        className={`flex flex-col items-center justify-center py-1 px-1.5 sm:px-2.5 rounded-full transition-colors ${
          isMenActive
            ? "text-[#B8933F] font-semibold"
            : "text-[#6E675F] hover:text-[#B8933F]"
        }`}
      >
        <MaleIcon
          className={`w-4.5 h-4.5 ${isMenActive ? "text-[#B8933F]" : "text-[#6E675F]"}`}
          strokeWidth={isMenActive ? 2.1 : 1.7}
        />
        <span className="text-[8.5px] sm:text-[9px] tracking-wider uppercase mt-0.5 font-medium">
          Men
        </span>
      </Link>

      {/* 4. GIFTS MENU (For Her / For Him) */}
      <button
        type="button"
        onClick={() => setGiftsOpen((prev) => !prev)}
        aria-expanded={giftsOpen}
        aria-label="Gifts menu"
        className={`flex flex-col items-center justify-center py-1 px-1.5 sm:px-2.5 rounded-full transition-colors cursor-pointer ${
          isGiftsActive || giftsOpen
            ? "text-[#B8933F] font-semibold"
            : "text-[#6E675F] hover:text-[#B8933F]"
        }`}
      >
        <Gift className={`w-4.5 h-4.5 ${isGiftsActive || giftsOpen ? "stroke-[2.2]" : "stroke-[1.7]"}`} />
        <span className="text-[8.5px] sm:text-[9px] tracking-wider uppercase mt-0.5 font-medium">
          Gifts
        </span>
      </button>

      {/* 5. TOP DEALS with SALE badge */}
      <Link
        href="/top-deals"
        className={`relative flex flex-col items-center justify-center py-1 px-1.5 sm:px-2.5 rounded-full transition-colors ${
          isDealsActive
            ? "text-[#B8933F] font-semibold"
            : "text-[#6E675F] hover:text-[#B8933F]"
        }`}
      >
        <div className="relative">
          <Tag className={`w-4.5 h-4.5 ${isDealsActive ? "stroke-[2.2]" : "stroke-[1.7]"}`} />
          <span className="absolute -top-1.5 -right-2.5 bg-[#2A9D8F] text-white text-[6.5px] font-bold px-1 py-0.2 rounded-xs uppercase tracking-wider shadow-xs">
            SALE
          </span>
        </div>
        <span className="text-[8.5px] sm:text-[9px] tracking-wider uppercase mt-0.5 font-medium">
          Deals
        </span>
      </Link>

      {/* 6. USER PROFILE (if logged in) else LOGIN */}
      {mounted && isLoggedIn && user ? (
        <Link
          href="/profile"
          className={`flex flex-col items-center justify-center py-1 px-1.5 sm:px-2.5 rounded-full transition-colors ${
            isProfileActive
              ? "text-[#B8933F] font-semibold"
              : "text-[#6E675F] hover:text-[#B8933F]"
          }`}
        >
          {user.avatar || user.picture || user.image ? (
            <div className="relative w-4.5 h-4.5 rounded-full overflow-hidden ring-1.5 ring-[#B8933F] shadow-2xs">
              <Image
                src={user.avatar || user.picture || user.image!}
                alt={user.name || "User"}
                fill
                sizes="18px"
                unoptimized
                className="object-cover"
              />
            </div>
          ) : (
            <div className="w-4.5 h-4.5 rounded-full bg-gradient-to-tr from-[#9E7B2F] to-[#B8933F] text-white font-bold text-[8px] flex items-center justify-center ring-1 ring-white/80">
              {user.name ? user.name.slice(0, 2).toUpperCase() : "U"}
            </div>
          )}
          <span className="text-[8.5px] sm:text-[9px] tracking-wider uppercase mt-0.5 truncate max-w-[44px] font-medium">
            Profile
          </span>
        </Link>
      ) : (
        <Link
          href="/auth"
          className={`flex flex-col items-center justify-center py-1 px-1.5 sm:px-2.5 rounded-full transition-colors ${
            pathname === "/auth"
              ? "text-[#B8933F] font-semibold"
              : "text-[#6E675F] hover:text-[#B8933F]"
          }`}
        >
          <LogIn className="w-4.5 h-4.5 stroke-[1.8]" />
          <span className="text-[8.5px] sm:text-[9px] tracking-wider uppercase mt-0.5 font-medium">
            Login
          </span>
        </Link>
      )}
    </nav>
  );
}


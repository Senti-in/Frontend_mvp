// components/BottomNav.tsx
"use client";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  imgHouseLine,
  imgPiggyBank,
  imgGlobeSimple,
  imgImageRemovebgPreview11,
  imgSwap,
  imgLucyActive,
} from "@/constants/images";

interface NavItem {
  name: string;
  href: string;
  icon: any; // image src (png or svg)
}

/**
 * NavIcon
 * - src may be an imported module (with .src) or a raw url string
 * - active toggles the colored masked overlay
 */
const NavIcon: React.FC<{ src: any; active?: boolean; className?: string }> = ({ src, active = false, className }) => {
  const srcUrl = (src && (src.src ?? src)) || "";

  // activeColor should match the text active color in your nav (here we use the gradient used elsewhere)
  const activeBackground = "linear-gradient(135deg,#5b8fff,#4a70e0)"; // you can change to a single color if you prefer

  return (
    <div className={`relative inline-block ${className ?? "w-[25px] h-[25px]"}`} aria-hidden>
      {/* Native image used when inactive (and still provides fallback for older browsers) */}
      <img
        src={srcUrl}
        alt=""
        className={`w-full h-full object-contain transition-opacity duration-200 ${active ? "opacity-0" : "opacity-80"}`}
        draggable={false}
        // keep pointer events none so the link receives clicks
        style={{ pointerEvents: "none" }}
      />

      {/* Colored overlay using mask: works for both PNG and SVG in modern browsers */}
      <div
        className={`absolute inset-0 transition-opacity duration-200 ${active ? "opacity-100" : "opacity-0"}`}
        style={{
          background: activeBackground,
          WebkitMaskImage: `url(${srcUrl})`,
          maskImage: `url(${srcUrl})`,
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskSize: "contain",
          maskSize: "contain",
          WebkitMaskPosition: "center",
          maskPosition: "center",
          // ensure overlay doesn't capture pointer events
          pointerEvents: "none",
        }}
      />
    </div>
  );
};

export default function BottomNav() {
  const pathname = usePathname();

  const navigationItems: NavItem[] = [
    {
      name: "Home",
      href: "/dashboard",
      icon: imgHouseLine,
    },
    {
      name: "Vaults",
      href: "/vaults",
      icon: imgPiggyBank,
    },
    {
      name: "Lucy AI",
      href: "/lucy",
      icon: imgImageRemovebgPreview11,
    },
    {
      name: "Swap",
      href: "/swap",
      icon: imgSwap,
    },
    {
      name: "Discover",
      href: "/discover",
      icon: imgGlobeSimple,
    },
  ];

  const comingSoon = new Set(["Discover"]);

  return (
    <nav
      className="fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-full md:hidden shadow-lg px-3 h-[60px] backdrop-blur-sm"
      aria-label="Bottom navigation"
    >
      <ul className="flex items-center justify-between gap-2 h-full">
        {navigationItems.map((item) => {
          const isActive = pathname === item.href;

          // Coming soon disabled item
          if (comingSoon.has(item.name)) {
            return (
              <li key={item.name} className="flex-1 h-full">
                <button
                  disabled
                  aria-disabled="true"
                  className="w-full h-full flex flex-col items-center justify-center gap-1 rounded-lg opacity-60 cursor-not-allowed text-[#A4A4A4]"
                >
                  <NavIcon src={item.icon} active={false} />
                  <span className="text-[10px]">{item.name}</span>
                </button>
              </li>
            );
          }

          // Default navigation items
          return (
            <li key={item.name} className="flex-1 h-full">
              <Link
                href={item.href}
                className={`w-full h-full flex flex-col items-center justify-center gap-1 py-2 rounded-lg transition-all duration-200 ${
                  isActive
                    ? "text-[rgb(91,143,255)]"
                    : "text-[#A4A4A4] hover:text-white hover:bg-[#333333]"
                }`}
              >
                <NavIcon src={isActive && item.name === "Lucy AI" ? imgLucyActive : item.icon} active={isActive && item.name !== "Lucy AI"} />
                <span className="text-[10px] font-medium">{item.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

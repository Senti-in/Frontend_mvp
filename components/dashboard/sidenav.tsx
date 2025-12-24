"use client";
import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  imgLayer1,
  imgShortLogo,
  imgHouseLine,
  imgPiggyBank,
  imgGlobeSimple,
  imgPaperPlaneRight,
  imgImageRemovebgPreview11,
} from "@/constants/images";

/**
 * Next.js + Tailwind conversion of the original Sidebar component.
 * - Keeps the same behavior: collapsible sidebar, active state, disabled items, special "Lucy AI" glow and badges.
 * - Uses Tailwind utilities and a few inline styles for shadows/gradients that are cumbersome to express purely with Tailwind.
 *
 * Drop this file in your `components/` folder (e.g. components/Sidebar.jsx) and ensure Tailwind is configured.
 */

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const pathname = usePathname() ?? "/";
  const router = useRouter();

  const navItems = [
    { id: "portfolio", icon: imgHouseLine, label: "Portfolio", path: "/dashboard" },
    { id: "vaults", icon: imgPiggyBank, label: "Vaults", path: "/vaults" },
    { id: "activity", icon: imgPaperPlaneRight, label: "Activity", path: "/activity" },
    { id: "lucy", icon: imgImageRemovebgPreview11, label: "Lucy AI", path: "/lucy", isSpecial: true },
    { id: "discover", icon: imgGlobeSimple, label: "Discover", path: "/discover", disabled: true },
  ];

  const toggleSidebar = () => setIsCollapsed((s) => !s);

  const handleNavClick = (item: { id: string; icon: string; label: string; path: string; isSpecial?: undefined; disabled?: undefined; } | { id: string; icon: string; label: string; path: string; isSpecial: boolean; disabled?: undefined; } | { id: string; icon: string; label: string; path: string; disabled: boolean; isSpecial?: undefined; }) => {
    if (item.disabled) return;
    router.push(item.path);
  };

  const isActive = (path: string) => {
    if (path === "/") return pathname === "/" || pathname === "";
    return pathname === path;
  };

  return (
    <aside
      className={`relative rounded-2xl transition-all z-30 overflow-visible
        ${isCollapsed ? "w-20 px-2" : "w-60 px-3"} py-6 my-5 ml-5`}
      style={{
        height: "calc(100vh - 40px)",
        background:
          "linear-gradient(180deg, #171717 0%, #141414 100%)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow:
          "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
        backdropFilter: "blur(10px)",
      }}
    >
      {/* gradient top line (pseudo-element replacement) */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 right-0"
        style={{
          height: 1,
          background:
            "linear-gradient(90deg, transparent, rgba(74,112,224,0.3), transparent)",
        }}
      />

      {/* Collapse Button */}
      <button
        onClick={toggleSidebar}
        aria-label="Toggle sidebar"
        className={`absolute bottom-5 right-[-16px] w-8 h-8 rounded-lg flex items-center justify-center
          border transition transform hover:scale-105 shadow-sm
          ${isCollapsed ? "bg-white/6 border-white/8 text-white/70" : "bg-white/6 border-white/8 text-white/70"}`}
        style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.2)" }}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d={isCollapsed ? "M6 3L11 8L6 13" : "M10 3L5 8L10 13"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Logo (expanded) */}
      <div
        className={`w-full flex justify-center items-center transition-all duration-300 origin-center ${
          isCollapsed ? "opacity-0 scale-95 pointer-events-none" : "opacity-100 scale-100"
        }`}
      >
        <div style={{ width: "120px", height: "48px" }} className="relative">
          <img src={imgLayer1} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
      </div>

      {/* Logo Icon (collapsed) */}
      <div
        className={`absolute left-1/2 transform -translate-x-1/2 top-6 transition-all duration-300
          ${isCollapsed ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"}`}
        style={{ width: 40, height: 40 }}
      >
        <div className="w-10 h-10 flex items-center justify-center">
          <img src={imgShortLogo} alt="Logo Icon" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
      </div>

      {/* Spacer so logo area and nav don't overlap */}
      <div className={`${isCollapsed ? "mt-12" : "mt-10"} flex-0`} />

      {/* Nav */}
      <nav className="flex flex-col gap-2 w-full">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <div
              key={item.id}
              role="button"
              onClick={() => handleNavClick(item)}
              title={isCollapsed ? item.label : ""}
              className={`relative flex items-center gap-1 rounded-xl transition-all duration-200 hover:bg-[rgba(255,255,255,0.04)] hover:border-[rgba(255,255,255,0.06)] hover:translate-x-[4px] w-full
                ${isCollapsed ? "py-3 justify-center" : "py-3 px-4 justify-start"}
                ${item.disabled ? "opacity-60 cursor-not-allowed pointer-events-none" : "cursor-pointer"}
                ${active ? "bg-gradient-to-r from-[rgba(74,112,224,0.12)] to-[rgba(74,112,224,0.08)] border border-[rgba(74,112,224,0.2)] shadow-[0_2px_8px_rgba(74,112,224,0.1)]" : ""}
                `}
              style={{ border: active ? "1px solid rgba(74,112,224,0.2)" : "1px solid transparent" }}
            >
              {/* left highlight indicator (approximation of ::before) */}
              <div
                aria-hidden
                className="absolute left-0 top-1/2 transform -translate-y-1/2 rounded-r"
                style={{
                  width: 3,
                  height: active ? "70%" : "0%",
                  background: "linear-gradient(180deg,#4a70e0,#5b8fff)",
                  opacity: active ? 1 : 0,
                  transition: "height 0.2s ease, opacity 0.2s ease",
                }}
              />

              {/* Icon wrapper */}
              <div className="relative flex items-center justify-center" style={{ width: 28, height: 28 }}>
                <img src={item.icon} alt={item.label} className={`w-6 h-6 ${item.disabled ? "w-7 h-6" : ""}`} style={{ opacity: active ? 1 : 0.85, filter: active ? "brightness(1.2)" : "brightness(0.9)", transform: active ? "scale(1.05)" : "scale(1)" }} />

                {/* special glow for AI item (when not collapsed) */}
                {item.isSpecial && !isCollapsed && (
                  <span
                    aria-hidden
                    className="absolute inset-0 rounded-full pointer-events-none"
                    style={{
                      background: "radial-gradient(circle, rgba(74,112,224,0.4) 0%, transparent 70%)",
                      animation: "pulseGlow 2s ease-in-out infinite",
                    }}
                  />
                )}
              </div>

              {/* Text */}
              <div className={`${isCollapsed ? "opacity-0 w-0 -translate-x-2 pointer-events-none" : "opacity-100 w-auto"} transition-all duration-300 flex items-center gap-2`}>
                <span className={`font-medium text-sm ${active ? "text-[#5b8fff] font-semibold" : "text-[#b8b8b8]"}`}>
                  {item.label}
                </span>

                {/* coming soon badge */}
                {item.disabled && !isCollapsed && (
                  <span className=" inline-block text-center text-[8px] uppercase px-2 py-0.5 rounded-full" style={{ background: "rgba(255,165,0,0.15)", border: "1px solid rgba(255,165,0,0.3)", color: "#ffa500" }}>
                    Coming Soon
                  </span>
                )}

                {/* AI badge */}
                {item.isSpecial && !isCollapsed && (
                  <span className=" inline-flex items-center text-[9px] font-extrabold uppercase px-3 py-0.5 rounded-full relative overflow-hidden" style={{ background: "linear-gradient(135deg, rgba(74,112,224,0.25), rgba(91,143,255,0.25))", border: "1px solid rgba(74,112,224,0.4)", color: "#5b8fff", boxShadow: "0 2px 8px rgba(74,112,224,0.2)" }}>
                    AI
                    {/* shimmer */}
                    <span
                      aria-hidden
                      className="absolute top-0 left-[-100%] h-full"
                      style={{
                        width: "100%",
                        background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)",
                        animation: "shimmer 2s infinite",
                      }}
                    />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Inline keyframes for pulseGlow & shimmer (Tailwind can't create custom keyframes at runtime) */}
      <style jsx>{`
        @keyframes pulseGlow {
          0%, 100% {
            opacity: 0.4;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.2);
          }
        }
        @keyframes shimmer {
          0% { left: -100%; }
          100% { left: 100%; }
        }
      `}</style>
    </aside>
  );
}

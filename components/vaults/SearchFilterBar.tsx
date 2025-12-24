"use client";

import React, { useState } from "react";

type Filters = {
  risk: string;
  apyRange: string;
  assetType: string;
};

type Props = {
  searchQuery: string;
  onSearchChange: (v: string) => void;
  filters: Filters;
  onFiltersChange: (f: Filters) => void;
};

export default function SearchFilterBar({ searchQuery, onSearchChange, filters, onFiltersChange }: Props) {
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const handleFilterChange = (filterType: keyof Filters, value: string) => {
    onFiltersChange({
      ...filters,
      [filterType]: value,
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      risk: "all",
      apyRange: "all",
      assetType: "all",
    });
    onSearchChange("");
    setIsFiltersOpen(false);
  };

  const hasActiveFilters =
    filters.risk !== "all" ||
    filters.apyRange !== "all" ||
    filters.assetType !== "all" ||
    Boolean(searchQuery && searchQuery.trim().length > 0);

  return (
    <div className="flex flex-wrap gap-4 items-start w-full">
      {/* Search */}
      <div className="flex-1 min-w-[200px]">
        <div className="relative">
          {/* icon */}
          <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#9a9a9a]">
            <svg className="w-5 h-5" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
              <path d="M9 17C13.4183 17 17 13.4183 17 9C17 4.58172 13.4183 1 9 1C4.58172 1 1 4.58172 1 9C1 13.4183 4.58172 17 9 17Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M19 19L14.65 14.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search vaults by name or token..."
            className="w-full pl-12 pr-10 py-3 bg-[#1a1a1a] border border-white/8 rounded-xl text-xs md:text-sm text-[#d8e1f2] placeholder:text-[#9a9a9a] focus:outline-none focus:border-[rgba(74,112,224,0.6)] focus:bg-[#202020]"
            aria-label="Search vaults"
          />

          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#9a9a9a] rounded hover:text-white"
              aria-label="clear search"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="relative">
        <button
          onClick={() => setIsFiltersOpen((s) => !s)}
          className={`flex items-center gap-2 px-4 py-3 bg-[#1a1a1a] border rounded-xl text-sm font-medium text-[#d8e1f2] transition ${
            isFiltersOpen ? "border-[rgba(74,112,224,0.3)] bg-[#202020]" : "border-white/8"
          } ${hasActiveFilters ? "border-[rgba(74,112,224,0.5)]" : ""}`}
          aria-expanded={isFiltersOpen}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
            <path d="M3 4.5H15M5.25 9H12.75M7.5 13.5H10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>

          <span className="max-sm:text-xs">Filters</span>

          {hasActiveFilters && (
            <span className="relative">
              <span className="absolute -top-2 -right-2 w-2 h-2 bg-[#5b8fff] rounded-full" />
            </span>
          )}
        </button>

        {/* Dropdown */}
        {isFiltersOpen && (
          <div className="absolute right-0 mt-2 w-[250px] md:w-[320px] z-30 bg-[#1a1a1a] border border-white/8 rounded-xl p-3 md:p-5 shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
            {/* Risk */}
            <div className="mb-4">
              <div className="text-xs font-semibold text-[#d8e1f2] uppercase mb-3">Risk Level</div>
              <div className="flex flex-wrap gap-2">
                {["all", "Low", "Medium", "High"].map((risk) => {
                  const value = risk.toLowerCase();
                  const active = filters.risk === value;
                  return (
                    <button
                      key={risk}
                      onClick={() => handleFilterChange("risk", value)}
                      className={`px-3 py-2 rounded-md text-[10px] md:text-sm font-medium transition ${
                        active
                          ? "bg-gradient-to-r from-[#4a70e0] to-[#5b8fff] text-white border border-[rgba(74,112,224,0.3)]"
                          : "bg-[#141414] border border-white/8 text-[#9a9a9a] hover:bg-[#202020] hover:text-[#d8e1f2]"
                      }`}
                    >
                      {risk === "all" ? "All" : risk}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* APY */}
            <div className="mb-4">
              <div className="text-xs font-semibold text-[#d8e1f2] uppercase mb-3">APY Range</div>
              <div className="flex flex-wrap gap-2">
                {["all", "low", "medium", "high"].map((apy) => {
                  const active = filters.apyRange === apy;
                  return (
                    <button
                      key={apy}
                      onClick={() => handleFilterChange("apyRange", apy)}
                      className={`px-3 py-2 rounded-md text-[10px] md:text-sm font-medium transition ${
                        active
                          ? "bg-gradient-to-r from-[#4a70e0] to-[#5b8fff] text-white border border-[rgba(74,112,224,0.3)]"
                          : "bg-[#141414] border border-white/8 text-[#9a9a9a] hover:bg-[#202020] hover:text-[#d8e1f2]"
                      }`}
                    >
                      {apy === "all" ? "All" : apy === "low" ? "< 10%" : apy === "medium" ? "10-20%" : "> 20%"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Asset */}
            <div className="mb-3">
              <div className="text-xs font-semibold text-[#d8e1f2] uppercase mb-3">Asset Type</div>
              <div className="flex flex-wrap gap-2">
                {["all", "USDT", "USDC", "ETH", "BTC", "SOL"].map((asset) => {
                  const value = asset.toLowerCase();
                  const active = filters.assetType === value;
                  return (
                    <button
                      key={asset}
                      onClick={() => handleFilterChange("assetType", value)}
                      className={`px-3 py-2 rounded-md text-[10px] md:text-sm font-medium transition ${
                        active
                          ? "bg-gradient-to-r from-[#4a70e0] to-[#5b8fff] text-white border border-[rgba(74,112,224,0.3)]"
                          : "bg-[#141414] border border-white/8 text-[#9a9a9a] hover:bg-[#202020] hover:text-[#d8e1f2]"
                      }`}
                    >
                      {asset === "all" ? "All" : asset}
                    </button>
                  );
                })}
              </div>
            </div>

            {hasActiveFilters && (
              <div className="mt-2">
                <button
                  onClick={clearFilters}
                  className="w-full px-4 py-2 rounded-md bg-transparent border border-white/8 text-[10px] md:text-sm font-medium text-[#9a9a9a] hover:bg-[#202020] hover:text-[#d8e1f2]"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

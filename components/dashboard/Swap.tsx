// components/Swap.tsx
"use client";
import React, { useEffect, useMemo, useState } from "react";
import Modal from "../ui/Modal";
import {
  imgUSDT,
  imgUSDC,
  imgSOL,
  imgSwap,
} from "@/constants/images";
import { useWalletBalancesRealtime } from "@/hooks/useWalletBalancesRealtime";

type Token = {
  id: string;
  name: string;
  symbol: string;
  icon: string;
  balance: string; // human readable
  price: number; // USD price
  raw?: any;
};

function SwapConfirmation({
  isOpen,
  onClose,
  swapData,
  onConfirm,
}: {
  isOpen: boolean;
  onClose: () => void;
  swapData: any | null;
  onConfirm: () => void;
}) {
  if (!swapData) return null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} centerOnMobile>
      <div className="flex flex-col gap-6 w-full py-5">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-[#d8e1f2]">Confirm Swap</h3>
          <p className="text-sm text-[#9a9a9a] mt-1">Review your swap details before confirming</p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 flex flex-col gap-2">
              <span className="text-xs font-medium text-[#9a9a9a] uppercase tracking-wide">From</span>
              <div className="flex items-center gap-3 text-[#d8e1f2] font-semibold text-base">
                <img src={swapData.fromToken.icon} alt={swapData.fromToken.symbol} className="w-6 h-6 rounded-full" />
                <span>{swapData.fromAmount} {swapData.fromToken.symbol}</span>
              </div>
            </div>

            <div className="flex-shrink-0 text-[#5b8fff]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="inline-block">
                <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>

            <div className="flex-1 flex flex-col gap-2 text-right">
              <span className="text-xs font-medium text-[#9a9a9a] uppercase tracking-wide">To</span>
              <div className="flex items-center justify-end gap-3 text-[#d8e1f2] font-semibold text-base">
                <span>{swapData.toAmount} {swapData.toToken.symbol}</span>
                <img src={swapData.toToken.icon} alt={swapData.toToken.symbol} className="w-6 h-6 rounded-full" />
              </div>
            </div>
          </div>

          <div className="h-px bg-white/8" />

          <div className="bg-[#1a1a1a] border border-white/8 rounded-md p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#9a9a9a]">Exchange Rate</span>
              <span className="font-semibold text-[#d8e1f2]">1 {swapData.fromToken.symbol} = {swapData.bestPrice} {swapData.toToken.symbol}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#9a9a9a]">Slippage Tolerance</span>
              <span className="font-semibold text-[#d8e1f2]">{swapData.slippage}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#9a9a9a]">Network Fee</span>
              <span className="font-semibold text-[#d8e1f2]">{swapData.fee}%</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 max-sm:text-xs rounded-lg bg-[rgba(255,255,255,0.05)] border border-white/8 text-[#d8e1f2] font-semibold hover:bg-[rgba(255,255,255,0.08)] transition"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            className="flex-1 py-3  max-sm:text-xs rounded-lg bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white font-semibold hover:shadow-lg transition"
          >
            Confirm Swap
          </button>
        </div>
      </div>
    </Modal>
  );
}

function SwapProcessing({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} centerOnMobile>
      <div className="flex flex-col items-center justify-center gap-6 min-h-[240px]">
        <div className="w-20 h-20 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full border-4 border-[rgba(74,112,224,0.2)] border-t-[rgba(91,143,255,1)] animate-spin" />
        </div>
        <h3 className="text-lg font-semibold text-[#d8e1f2]">Processing Swap</h3>
        <p className="text-sm text-[#9a9a9a]">Your swap is being processed. Please wait...</p>
      </div>
    </Modal>
  );
}

function SwapSuccess({
  isOpen,
  onClose,
  swapData,
}: {
  isOpen: boolean;
  onClose: () => void;
  swapData: any | null;
}) {
  if (!swapData) return null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} centerOnMobile>
      <div className="flex flex-col items-center gap-6 w-full">
        <div className="w-16 h-16 flex items-center justify-center">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="w-16 h-16">
            <defs>
              <linearGradient id="successGradientModal" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#00d37b" />
                <stop offset="100%" stopColor="#00a85f" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="32" fill="url(#successGradientModal)"/>
            <path d="M20 32L28 40L44 24" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        <h3 className="text-xl font-semibold text-[#d8e1f2]">Swap Successful!</h3>
        <p className="text-sm text-[#9a9a9a]">Your swap has been completed successfully.</p>

        <div className="w-full bg-[#1a1a1a] border border-white/8 rounded-md p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[#9a9a9a]">Swapped</span>
            <span className="font-semibold text-[#d8e1f2]">{swapData.fromAmount} {swapData.fromToken.symbol}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-[#9a9a9a]">Received</span>
            <span className="font-semibold text-[#d8e1f2]">{swapData.toAmount} {swapData.toToken.symbol}</span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-lg bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white font-semibold hover:shadow-lg transition"
        >
          Done
        </button>
      </div>
    </Modal>
  );
}

export default function Swap() {
  // wallet balances + prices hook
  const { solBalance, tokens: walletTokens, prices, bySymbol, loading } = useWalletBalancesRealtime();

  // local UI state (kept same)
  const [fromToken, setFromToken] = useState("SOL");
  const [toToken, setToToken] = useState("USDC");
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [isSwapping, setIsSwapping] = useState(false);
  const [autoSlippage, setAutoSlippage] = useState(true);
  const [customSlippage, setCustomSlippage] = useState("");
  const [selectedSlippage, setSelectedSlippage] = useState("0.5");
  const [showSlippageSettings, setShowSlippageSettings] = useState(false);
  const [showTxDetails, setShowTxDetails] = useState(false);
  const [bestPrice, setBestPrice] = useState("1.0005");
  const [fee, setFee] = useState("0.05");
  const [swapState, setSwapState] = useState<"normal" | "confirm" | "processing" | "success">("normal");
  const [swapConfirmationData, setSwapConfirmationData] = useState<any>(null);

  // fallback static tokens (used when wallet doesn't have those tokens)
  const staticTokens: Token[] = [
    { id: "usdt", name: "Tether", symbol: "USDT", icon: imgUSDT, balance: "0.00", price: 1.0 },
    { id: "usdc", name: "USDC", symbol: "USDC", icon: imgUSDC, balance: "0.00", price: 1.0 },
    { id: "sol", name: "Solana", symbol: "SOL", icon: imgSOL, balance: "0.00", price: 150.25 },
  ];

  // Build available tokens from wallet data + fallbacks.
  // We map symbols to icons via known mapping; if wallet provides tokenIcon use that.
  const iconBySymbol: Record<string, string> = {
    USDT: imgUSDT,
    USDC: imgUSDC,
    SOL: imgSOL,
  };

  const availableTokens: Token[] = useMemo(() => {
    const map = new Map<string, Token>();

    // native SOL if present
    if (typeof solBalance === "number" && !Number.isNaN(solBalance)) {
      const price = (prices && (prices as any)["SOL"]?.price) ?? staticTokens.find(t => t.symbol === "SOL")!.price;
      map.set("SOL", {
        id: "sol",
        name: "Solana",
        symbol: "SOL",
        icon: iconBySymbol.SOL,
        balance: Number(solBalance).toFixed(6),
        price: typeof price === "number" ? price : staticTokens.find(t => t.symbol === "SOL")!.price,
      });
    }

    // wallet SPL tokens from hook
    walletTokens.forEach((t) => {
      const symbol = (t.tokenSymbol ?? "").toUpperCase();
      if (!symbol) return;
      const pythEntry = (prices as any)[symbol];
      const price = pythEntry?.price ?? (staticTokens.find(s => s.symbol === symbol)?.price ?? 0);
      const ui = typeof t.uiAmount === "number" ? t.uiAmount : (t.uiAmount === undefined ? 0 : Number(t.uiAmount));
      map.set(symbol, {
        id: t.mint,
        name: t.tokenName ?? symbol,
        symbol,
        icon: t.tokenIcon ?? iconBySymbol[symbol] ?? iconBySymbol.SOL,
        balance: (ui || 0).toString(),
        price: typeof price === "number" ? price : 0,
        raw: t,
      });
    });

    // ensure USDT/USDC exist even if wallet doesn't have them (fallback)
    ["SOL", "USDC"].forEach(sym => {
      if (!map.has(sym)) {
        const fallback = staticTokens.find(s => s.symbol === sym)!;
        const pythEntry = (prices as any)[sym];
        const price = pythEntry?.price ?? fallback.price;
        map.set(sym, {
          id: fallback.id,
          name: fallback.name,
          symbol: sym,
          icon: fallback.icon,
          balance: fallback.balance,
          price: typeof price === "number" ? price : fallback.price,
        });
      }
    });

    // return as array ordered (USDT, USDC, SOL, then others)
    const order = ["SOL", "USDC", "USDT"];
    const ordered: Token[] = [];
    order.forEach(s => {
      if (map.has(s)) ordered.push(map.get(s)!);
      map.delete(s);
    });
    for (const token of map.values()) ordered.push(token);
    return ordered;
  }, [solBalance, walletTokens, prices]);

  // Helper to find token by symbol from availableTokens
  const findTokenBySymbol = (sym: string | undefined) => {
    if (!sym) return undefined;
    return availableTokens.find(t => t.symbol.toUpperCase() === sym.toUpperCase());
  };

  // keep current from/to tokens in sync when availableTokens change
  useEffect(() => {
    if (!availableTokens || availableTokens.length === 0) return;
    // If current selections are not in the new list, pick first two different tokens
    const fromExists = !!findTokenBySymbol(fromToken);
    const toExists = !!findTokenBySymbol(toToken);
    if (!fromExists) setFromToken(availableTokens[0].symbol);
    if (!toExists) {
      const alt = availableTokens.find(t => t.symbol !== (fromExists ? fromToken : availableTokens[0].symbol));
      setToToken(alt ? alt.symbol : availableTokens[0].symbol);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableTokens]);

  // derived token data for UI
  const fromTokenData = useMemo(() => findTokenBySymbol(fromToken) ?? availableTokens[0], [fromToken, availableTokens]);
  const toTokenData = useMemo(() => findTokenBySymbol(toToken) ?? availableTokens[1] ?? availableTokens[0], [toToken, availableTokens]);

  // Recalculate toAmount whenever input or tokens or prices change
  useEffect(() => {
    if (fromAmount && fromTokenData && toTokenData) {
      // compute using USD prices to be robust: fromAmount * fromPrice / toPrice
      const fromNum = parseFloat(fromAmount.replace(/,/g, "")) || 0;
      const priceFrom = Number(fromTokenData.price) || 0;
      const priceTo = Number(toTokenData.price) || 1;
      // if priceTo is zero fallback to 1 to avoid NaN
      const calculated = priceTo === 0 ? 0 : (fromNum * priceFrom) / priceTo;
      setToAmount(calculated ? calculated.toFixed(6) : "0.000000");
      setShowTxDetails(true);
      // update bestPrice string to represent 1 fromToken = X toToken
      const best = priceFrom / (priceTo || 1);
      setBestPrice(best.toFixed(6));
    } else {
      setToAmount("");
      setShowTxDetails(false);
    }
  }, [fromAmount, fromTokenData, toTokenData]);

  const handleSwapTokens = () => {
    setIsSwapping(true);
    setTimeout(() => {
      // swap symbols
      const tmp = fromToken;
      setFromToken(toToken);
      setToToken(tmp);
      // swap amounts visually
      const tmpAmt = fromAmount;
      setFromAmount(toAmount);
      setToAmount(tmpAmt);
      setIsSwapping(false);
    }, 300);
  };

  const handleSwapClick = () => {
    if (!fromAmount || parseFloat(fromAmount.replace(/,/g, "")) <= 0) return;
    setSwapConfirmationData({
      fromToken: fromTokenData,
      toToken: toTokenData,
      fromAmount,
      toAmount,
      bestPrice,
      fee,
      slippage: getCurrentSlippage(),
    });
    setSwapState("confirm");
  };

  const handleConfirmSwap = () => {
    setSwapState("processing");
    setTimeout(() => {
      setSwapState("success");
    }, 3000);
  };

  const handleCancelSwap = () => {
    setSwapState("normal");
    setSwapConfirmationData(null);
  };

  const handleSwapSuccess = () => {
    setSwapState("normal");
    setSwapConfirmationData(null);
    setFromAmount("");
    setToAmount("");
  };

  const slippageOptions = ["0.5", "1", "2", "5", "custom"];
  const handleSlippageChange = (value: string) => {
    if (value === "custom") {
      setAutoSlippage(false);
      setSelectedSlippage("custom");
    } else {
      setSelectedSlippage(value);
      setCustomSlippage("");
    }
  };
  const handleCustomSlippageChange = (value: string) => {
    setCustomSlippage(value);
    setSelectedSlippage("custom");
  };
  const getCurrentSlippage = () => {
    if (autoSlippage) return "Auto";
    if (selectedSlippage === "custom") return customSlippage ? `${customSlippage}%` : "Custom";
    return `${selectedSlippage}%`;
  };

  return (
    <div className="flex-1 md:min-w-[380px] bg-[#141414] rounded-xl p-3 md:p-5 flex flex-col gap-4 border border-white/8 shadow-sm relative">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-[#d8e1f2] m-0">Swap</h2>
        <button
          aria-label="Swap settings"
          onClick={() => setShowSlippageSettings((s) => !s)}
          className="p-2 rounded-md bg-white/5 border border-white/8 text-white/70 hover:bg-white/10 transition"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="block">
            <path d="M10 2.5C10.4142 2.5 10.75 2.83579 10.75 3.25V4.5C10.75 4.91421 10.4142 5.25 10 5.25C9.58579 5.25 9.25 4.91421 9.25 4.5V3.25C9.25 2.83579 9.58579 2.5 10 2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M10 14.75C10.4142 14.75 10.75 15.0858 10.75 15.5V16.75C10.75 17.1642 10.4142 17.5 10 17.5C9.58579 17.5 9.25 17.1642 9.25 16.75V15.5C9.25 15.0858 9.58579 14.75 10 14.75Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M4.5 10C4.5 9.58579 4.16421 9.25 3.75 9.25H2.5C2.08579 9.25 1.75 9.58579 1.75 10C1.75 10.4142 2.08579 10.75 2.5 10.75H3.75C4.16421 10.75 4.5 10.4142 4.5 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M17.5 10C17.5 9.58579 17.1642 9.25 16.75 9.25H15.5C15.0858 9.25 14.75 9.58579 14.75 10C14.75 10.4142 15.0858 10.75 15.5 10.75H16.75C17.1642 10.75 17.5 10.4142 17.5 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M6.5 5.5L7.5 6.5M12.5 13.5L13.5 14.5M13.5 5.5L12.5 6.5M7.5 13.5L6.5 14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      {/* Slippage settings */}
      {showSlippageSettings && (
        <div className="p-3 bg-[#1a1a1a] rounded-lg border border-white/8 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#d8e1f2]">Slippage Tolerance</span>
            <button
              onClick={() => {
                setAutoSlippage((s) => !s);
                if (!autoSlippage) {
                  setSelectedSlippage("0.5");
                  setCustomSlippage("");
                }
              }}
              className="flex items-center gap-3 text-sm text-[#9a9a9a] hover:text-[#d8e1f2]"
            >
              <span>Auto</span>
              <label className="relative inline-block w-11 h-6">
                <input className="sr-only" type="checkbox" checked={autoSlippage} />
                <span className="absolute inset-0 rounded-full transition-colors" style={{ background: autoSlippage ? "linear-gradient(135deg,#4a70e0,#5b8fff)" : "rgba(255,255,255,0.1)" }} />
                <span className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transform transition" style={{ transform: autoSlippage ? "translateX(20px)" : "translateX(0)" }} />
              </label>
            </button>
          </div>

          {!autoSlippage && (
            <div className="mt-3 flex flex-wrap gap-2">
              {slippageOptions.map((option) => (
                <button
                  key={option}
                  onClick={() => handleSlippageChange(option)}
                  className={`px-3 py-1 rounded-md text-sm font-medium ${selectedSlippage === option ? "bg-[rgba(74,112,224,0.2)] border border-[rgba(74,112,224,0.5)] text-[#5b8fff]" : "bg-[rgba(255,255,255,0.05)] border border-white/8 text-[#d8e1f2]"}`}
                >
                  {option === "custom" ? "Custom" : `${option}%`}
                </button>
              ))}

              {selectedSlippage === "custom" && (
                <div className="flex items-center gap-2 px-3 py-1 bg-[rgba(255,255,255,0.05)] border border-white/8 rounded-md min-w-[120px]">
                  <input
                    inputMode="decimal"
                    value={customSlippage}
                    onChange={(e) => handleCustomSlippageChange(e.target.value)}
                    placeholder="0.00"
                    className="flex-1 bg-transparent outline-none text-sm text-[#d8e1f2] placeholder:text-[#9a9a9a]"
                    type="number"
                    step="0.01"
                  />
                  <span className="text-sm text-[#9a9a9a]">%</span>
                </div>
              )}
            </div>
          )}

          <div className="mt-3 pt-2 text-xs text-[#9a9a9a] border-t border-white/8">Current: {getCurrentSlippage()}</div>
        </div>
      )}

      {/* Content - From */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-[#9a9a9a]">From</label>
        <div className="flex items-center gap-3 p-3 bg-[#1a1a1a] rounded-lg border border-white/8 focus-within:border-[rgba(74,112,224,0.6)]">
          <input
            className="flex-1 bg-transparent outline-none md:text-lg font-extrabold text-[#d8e1f2] placeholder:text-white/40"
            placeholder="0.00"
            value={fromAmount}
            onChange={(e) => setFromAmount(e.target.value)}
            type="text"
          />
          <div className="flex items-center gap-2 px-2 py-1 bg-[rgba(255,255,255,0.05)] border border-white/8 rounded-md">
            <img src={fromTokenData?.icon} alt={fromTokenData?.symbol} className="w-5 h-5 rounded-full" />
            <select
              value={fromToken}
              onChange={(e) => setFromToken(e.target.value)}
              className="bg-transparent outline-none text-xs md:text-sm font-semibold text-[#d8e1f2] pr-1 md:pr-2 md:min-w-[60px]"
            >
              {availableTokens.map((token) => (
                <option key={token.symbol} value={token.symbol}>{token.symbol}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="text-xs text-[#9a9a9a]">Balance: {fromTokenData?.balance} {fromTokenData?.symbol}</div>
      </div>

      {/* Swap icon */}
      <div className="flex justify-center -mt-1 z-10">
        <button
          onClick={handleSwapTokens}
          className={`w-8 h-8 rounded-full bg-[rgba(255,255,255,0.05)] border border-white/8 flex items-center justify-center transition transform ${isSwapping ? "anim-swapping" : "hover:scale-110 hover:bg-[rgba(74,112,224,0.2)]"}`}
          aria-label="Swap tokens"
        >
          <img src={imgSwap} alt="Swap" className="w-4 h-4 filter " />
        </button>
      </div>

      {/* Content - To */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-[#9a9a9a]">To</label>
        <div className="flex items-center gap-3 p-3 bg-[#1a1a1a] rounded-lg border border-white/8">
          <input
            className="flex-1 bg-transparent outline-none md:text-lg font-extrabold text-[#d8e1f2] placeholder:text-white/40"
            placeholder="0.00"
            value={toAmount}
            readOnly
            type="text"
          />
          <div className="flex items-center gap-2 px-2 py-1 bg-[rgba(255,255,255,0.05)] border border-white/8 rounded-md">
            <img src={toTokenData?.icon} alt={toTokenData?.symbol} className="w-5 h-5 rounded-full" />
            <select
              value={toToken}
              onChange={(e) => setToToken(e.target.value)}
              className="bg-transparent outline-none text-xs md:text-sm font-semibold text-[#d8e1f2] pr-1 md:pr-2 md:min-w-[60px]"
            >
              {availableTokens.map((token) => (
                <option key={token.symbol} value={token.symbol}>{token.symbol}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="text-xs text-[#9a9a9a]">Balance: {toTokenData?.balance} {toTokenData?.symbol}</div>
      </div>

      {/* Tx details */}
      <div className={`max-h-0 opacity-0 overflow-hidden transition-all duration-300 ${showTxDetails ? "max-h-[160px] opacity-100" : ""}`}>
        <div className="mt-1 p-3 bg-[#1a1a1a] rounded-md border border-white/8 flex flex-col gap-2">
          <div className="flex justify-between text-xs text-[#9a9a9a]">
            <span>Best Price</span>
            <span className="text-[#d8e1f2]">1 {fromTokenData?.symbol} = {bestPrice} {toTokenData?.symbol}</span>
          </div>
          <div className="flex justify-between text-xs text-[#9a9a9a]">
            <span>Fee</span>
            <span className="text-[#d8e1f2]">{fee}%</span>
          </div>
        </div>
      </div>

      {/* Swap button */}
      <button
        onClick={handleSwapClick}
        disabled={!fromAmount || parseFloat(fromAmount.replace(/,/g, "")) <= 0}
        className={`w-full py-2 rounded-lg text-sm font-semibold text-white transition ${!fromAmount || parseFloat(fromAmount.replace(/,/g, "")) <= 0 ? "opacity-50 cursor-not-allowed bg-[#5b8fff]" : "bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] border border-[rgba(74,112,224,0.3)] hover:-translate-y-0.5 shadow-[0_4px_12px_rgba(74,112,224,0.3)]"}`}
      >
        Review Swap
      </button>

      {/* Modals */}
      <SwapConfirmation
        isOpen={swapState === "confirm"}
        onClose={handleCancelSwap}
        swapData={swapConfirmationData}
        onConfirm={handleConfirmSwap}
      />

      <SwapProcessing
        isOpen={swapState === "processing"}
        onClose={() => { /* typically you don't want to allow closing while processing */ }}
      />

      <SwapSuccess
        isOpen={swapState === "success"}
        onClose={handleSwapSuccess}
        swapData={swapConfirmationData}
      />
    </div>
  );
}

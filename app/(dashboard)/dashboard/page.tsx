// src/app/dashboard/page.tsx
"use client";
import { useAuth } from "@/context/AuthContext";
import { useWalletContext } from "@/context/WalletContext";
import {
  imgPaperPlaneRight,
  imgDownload,
  imgVector3,
  imgBank,
} from "@/constants/images";
import { useState, useEffect, useRef, useCallback } from "react";
import { useWalletBalancesRealtime } from "@/hooks/useWalletBalancesRealtime";
import { useWalletAuth } from "@/hooks/useWalletAuth";
import { fmt } from "@/lib/helpers";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { usePythPrices } from "@/hooks/usePythPrices";
import Image from "next/image";
import LucyPromoCard from "@/components/dashboard/LucyPromoCard";
import Swap from "@/components/dashboard/Swap";

const ReceivePanel = dynamic(() => import("@/components/dashboard/RecievePanel"), { ssr: false });
const SendPanel = dynamic(() => import("@/components/dashboard/SendPanel"), { ssr: false });
const WithdrawModal = dynamic(() => import("@/components/dashboard/WithdrawModal"), { ssr: false });
const BankCardDepositModal = dynamic(() => import("@/components/dashboard/BankCardDepositModal"), { ssr: false });


export default function DashboardPage() {
  const { user } = useAuth();
  const { pubKey } = useWalletContext();
  const router = useRouter();
  const { solBalance, tokens, loading: balancesLoading, prices, bySymbol, totalUsd } = useWalletBalancesRealtime("https://api.devnet.solana.com");
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
 const isUpdatingUrlRef = useRef(false);

  useEffect(() => {
  if (typeof window === "undefined") return;

  const readSendParam = () => {
    const params = new URLSearchParams(window.location.search);
    return params.get("send") === "true";
  };

  // initial read on mount
  setSendOpen(readSendParam());

  // handler to run when location changes
  const onLocationChange = () => {
    // if we just updated the URL ourselves, ignore this event once
    if (isUpdatingUrlRef.current) {
      // clear the flag on next tick so future external changes still respond
      requestAnimationFrame(() => { isUpdatingUrlRef.current = false; });
      return;
    }
    const hasParam = readSendParam();
    setSendOpen(hasParam);
  };

  // monkey-patch history methods to emit a custom event 'locationchange'
  const _pushState = history.pushState;
  const _replaceState = history.replaceState;

  history.pushState = function (...args: any[]) {
    const result = _pushState.apply(this, args as any);
    const ev = new Event("locationchange");
    window.dispatchEvent(ev);
    return result;
  };

  history.replaceState = function (...args: any[]) {
    const result = _replaceState.apply(this, args as any);
    const ev = new Event("locationchange");
    window.dispatchEvent(ev);
    return result;
  };

  // listen to popstate (back/forward) and our custom locationchange
  window.addEventListener("popstate", onLocationChange);
  window.addEventListener("locationchange", onLocationChange);

  return () => {
    // restore
    history.pushState = _pushState;
    history.replaceState = _replaceState;
    window.removeEventListener("popstate", onLocationChange);
    window.removeEventListener("locationchange", onLocationChange);
  };
// eslint-disable-next-line react-hooks/exhaustive-deps
}, []);


useEffect(() => {
  // sync UI -> URL. Use a ref to avoid reacting to our own update
  if (typeof window === "undefined") return;

  const params = new URLSearchParams(window.location.search);
  const hasParam = params.get("send") === "true";

  if (sendOpen && !hasParam) {
    // add the param without adding history entry (use replace)
    isUpdatingUrlRef.current = true;
    router.replace("/dashboard?send=true");
    return;
  }

  if (!sendOpen && hasParam) {
    isUpdatingUrlRef.current = true;
    router.replace("/dashboard");
  }
// eslint-disable-next-line react-hooks/exhaustive-deps
}, [sendOpen]);
  
  // helper to get price number for a token or SOL (uses prices returned by the balances hook)
  const getPriceForToken = (symbolOrMint?: string) => {
    if (!symbolOrMint) return null;
    // prices object uses symbol keys like "SOL", "USDC", "USDT"
    const entry = (prices as any)?.[symbolOrMint];
    if (entry && typeof entry.price === "number") return entry.price;
    return null;
  };

  // per-token USD calculation for each token account
  const tokenRows = tokens.map((t) => {
    const ui = typeof t.uiAmount === "number" ? t.uiAmount : Number(t.amountRaw) / 10 ** t.decimals;
    const symbol = t.tokenSymbol ?? t.mint;
    const price = getPriceForToken(symbol); // might be null
    const usd = price != null ? ui * price : null;
    return { ...t, uiAmountDisplay: ui, price, usd, symbol };
  });

  // SOL USD value
  const solPrice = getPriceForToken("SOL");
  const solUsdValue = solBalance != null && solPrice != null ? solBalance * solPrice : null;

  return (
    <main className="flex-1 p-3 md:p-6 overflow-y-auto max-w-full">
      {/* Total Balance Card */}
      <div className="w-full flex flex-col gap-8 items-center justify-between mb-5">
        {/* Balance content */}
        <div className="w-full flex flex-col items-center gap-3">
          <div className="flex flex-col items-center gap-3 w-full px-3">
            <div className="flex items-center gap-2 justify-center">
              <span className="max-sm:text-sm lg:font-medium text-white/70 whitespace-nowrap">Total Balance</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="text-[40px] sm:text-5xl font-extrabold text-white leading-none tracking-tight">${typeof totalUsd === "number" ? totalUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}
</div>
              {/* <div className="flex items-center gap-2 text-sm font-medium text-emerald-400 whitespace-nowrap">
                <span className="text-xs">↑</span>
                <span className="text-emerald-400">+2.34% today</span>
              </div> */}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="w-full flex gap-3 items-center justify-around lg:justify-center max-md:px-3">
          <button
            onClick={() => setSendOpen(true)}
            className="lg:w-[180px] min-h-[80px] cursor-pointer lg:p-4 p-2 rounded-xl lg:bg-[rgba(255,255,255,0.05)] lg:border border-white/8 flex flex-col items-center gap-2 transition-transform duration-200 hover:bg-[rgba(255,255,255,0.1)] hover:-translate-y-0.5"
            aria-label="Send"
          >
            <div
              className="w-12 h-12 p-2 rounded-lg lg:rounded-full flex items-center justify-center mb-1 bg-[#618CF8] lg:bg-[rgba(16,185,129,0.8)]"
            >
              <img src={imgPaperPlaneRight} alt="Send" className="w-6 h-6" />
            </div>
            <span className="max-sm:text-xs font-semibold text-white/80">Send</span>
          </button>

          <button
            onClick={() => setReceiveOpen(true)}
            className=" lg:w-[180px] min-h-[80px] cursor-pointer lg:p-4 p-2 rounded-xl lg:bg-[rgba(255,255,255,0.05)] lg:border border-white/8 flex flex-col items-center gap-2 transition-transform duration-200 hover:bg-[rgba(255,255,255,0.1)] hover:-translate-y-0.5"
            aria-label="Receive"
          >
            <div
              className="w-12 h-12 rounded-lg lg:rounded-full flex items-center justify-center mb-1 bg-[#618CF8] lg:bg-[rgba(59,130,246,0.8)]"
            >
              <img src={imgDownload} alt="Receive" className="w-6 h-6" />
            </div>
            <span className="max-sm:text-xs font-semibold text-white/80">Receive</span>
          </button>

          <button
            onClick={() => setBankOpen(true)}
            className="lg:w-[180px] min-h-[80px] cursor-pointer lg:p-4 p-2 rounded-xl lg:bg-[rgba(255,255,255,0.05)] lg:border border-white/8 flex flex-col items-center gap-2 transition-transform duration-200 hover:bg-[rgba(255,255,255,0.1)] hover:-translate-y-0.5"
            aria-label="Buy / Deposit"
          >
            <div
              className="w-12 h-12 rounded-lg lg:rounded-full flex items-center justify-center mb-1 bg-[#618CF8] lg:bg-[rgba(168,85,247,0.8)]"
            >
              <img src={imgVector3} alt="Buy/Deposit" className="w-8 h-6" />
            </div>
            <span className="max-sm:text-xs font-semibold text-white/80 text-center">Buy</span>
          </button>

          <button
            onClick={() => setWithdrawOpen(true)}
            className=" lg:w-[180px] min-h-[80px] cursor-pointer lg:p-4 p-2 rounded-xl lg:bg-[rgba(255,255,255,0.05)] lg:border border-white/8 flex flex-col items-center gap-2 transition-transform duration-200 hover:bg-[rgba(255,255,255,0.1)] hover:-translate-y-0.5"
            aria-label="Withdraw"
          >
            <div
              className="w-12 h-12 rounded-lg lg:rounded-full flex items-center justify-center mb-1 bg-[#618CF8] lg:bg-[rgba(249,115,22,0.8)]"
            >
              <img src={imgBank} alt="Withdraw" className="w-6 h-6" />
            </div>
            <span className=" max-sm:text-xs font-semibold text-white/80">Withdraw</span>
          </button>
        </div>

      </div>

      <div className="w-fit mx-auto">
        <LucyPromoCard/>
      </div>
      


      <div className="lg:flex justify-between gap-10 my-10 items-stretch">
        {/* Your Assets */}
        <div className="mb-10 w-full lg:w-[60%] h-full lg:bg-[#141414] lg:p-6 rounded-2xl">
          <h3 className="text-xl font-semibold mb-4 text-[#d8e1f2]">Your Assets</h3>
          <div className="bg-[#1a1a1a] rounded-2xl p-4 flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <Image src="/images/sol.jpeg" alt="solana logo" width={40} height={40} className="rounded-full"/>
              <div>
                <div className="font-semibold text-lg">Solana</div>
                <div className="text-xs text-gray-300"> {solPrice != null ? `$${solPrice.toFixed(2)}` : ""}</div>
              </div>
            </div>

            <div className="text-right">
              <div className="font-semibold text-lg">
                {solBalance === null ? "—" : `${fmt(solBalance) } SOL`}
              </div>
              <div className="text-sm text-gray-300">
                ${solUsdValue != null ? fmt(solUsdValue) : "—"}
              </div>
            </div>
          </div>
          {/* Token list */}
          <div>
            {balancesLoading ? <div className="bg-[#1a1a1a] rounded-2xl p-4">Loading tokens…</div> : tokens.length === 0 ? (
              <div className="bg-[#1a1a1a] rounded-2xl p-4">No tokens</div>
            ) : (
              <div className="space-y-3">
                {tokenRows.map((r) => {
                  const shortenMint = `${r.mint.slice(0, 4)}...${r.mint.slice(-4)}`;
                  const fallbackLetters = r.mint.slice(0, 2).toUpperCase();
                  return (
                    <div key={r.accountAddress} className="bg-[#1a1a1a] rounded-2xl p-4 py-5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {r.tokenIcon ? <img src={r.tokenIcon} alt={r.tokenSymbol ?? 'token'} className="w-10 h-10 rounded-full" /> : <div className="w-10 h-10 rounded-full bg-black border  flex items-center justify-center text-[#D8E1F2] font-semibold">{fallbackLetters}</div>}
                        <div>
                          <div className="font-semibold ">{r.tokenName ?? r.mint}</div>
                          <div className="text-gray-300 text-xs">  {r.price != null ? `$${r.price.toFixed(2)}` : ""}</div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-semibold md:text-lg">{fmt(r.uiAmountDisplay) ?? (Number(r.amountRaw) / 10 ** r.decimals).toFixed(2)} {r.tokenSymbol ?? shortenMint}</div>
                        <div className="text-xs text-gray-300">
                          ${fmt(r.usd)} 
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="mb-6 max-md:hidden w-full lg:w-[40%] h-full">
          <Swap/>
        </div>

      </div>


      <ReceivePanel isOpen={receiveOpen} onClose={() => setReceiveOpen(false)}/>
      <SendPanel isOpen={sendOpen} onClose={() => setSendOpen(false)} />
      <WithdrawModal isOpen={withdrawOpen} onClose={() => setWithdrawOpen(false)}/>
      <BankCardDepositModal isOpen={bankOpen} onClose={() => setBankOpen(false)}/>
      {/* <ChatPanel open={chatOpen} onClose={() => setChatOpen(false)} /> */}
    </main>
  );
}

// src/components/WithdrawModal.tsx
"use client";
import React, { useEffect, useMemo, useState } from "react";
import Modal from "@/components/ui/Modal";
import {
  imgUSDT,
  imgUSDC,
  imgSOL,
  imgCryptocurrencyColorBtc,
} from "@/constants/images";
import { useWalletBalancesRealtime } from "@/hooks/useWalletBalancesRealtime";

type Crypto = {
  id: string; // mint or symbol fallback
  name: string;
  symbol: string;
  icon?: string | null;
  balance: string; // display-friendly
  uiAmount?: number;
  price: number; // USD price
};

type WithdrawModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function WithdrawModal({ isOpen, onClose }: WithdrawModalProps) {
  // Steps: 'form' -> 'review' -> 'processing' -> 'success'
  const [step, setStep] = useState<"form" | "review" | "processing" | "success">(
    "form"
  );
  const [selectedCrypto, setSelectedCrypto] = useState<Crypto | null>(null);
  const [selectedFiat, setSelectedFiat] = useState<string>("NGN");
  const [selectedBank, setSelectedBank] = useState<string>("");
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [withdrawalData, setWithdrawalData] = useState<any>(null);

  // fallback static tokens (used while hook has no data)
  const fallbackCryptos: Crypto[] = [
    { id: "USDT", name: "USDT", symbol: "USDT", icon: imgUSDT, balance: "1,234.56", uiAmount: 1234.56, price: 1.0 },
    { id: "USDC", name: "USDC", symbol: "USDC", icon: imgUSDC, balance: "2,345.67", uiAmount: 2345.67, price: 1.0 },
    { id: "SOL", name: "SOL", symbol: "SOL", icon: imgSOL, balance: "123.45", uiAmount: 123.45, price: 150.25 },
    
  ];

  const fiats = ["NGN","ZAR","GHS","KES","UGX","XOF","XAF"];
  const fxRates: Record<string, number> = { NGN: 1500, ZAR: 18.5, GHS: 12.2, KES: 130, UGX: 3800, XOF: 610, XAF: 610 }; // mock per 1 USD
  const banksByFiat: Record<string, string[]> = {
    NGN: ["Access Bank", "GTBank", "Zenith Bank", "UBA"],
    ZAR: ["FNB", "Standard Bank", "ABSA"],
    GHS: ["GCB", "Stanbic", "Ecobank"],
    KES: ["Equity Bank", "KCB", "ABSA Kenya"],
    UGX: ["Stanbic Uganda", "Centenary"],
    XOF: ["Ecobank", "UBA"],
    XAF: ["BGFI", "UBA"],
  };

  // --- Real-time hook ---
  const {
    solBalance,
    tokens: walletTokens,
    loading: balancesLoading,
    prices,
    bySymbol,
  } = useWalletBalancesRealtime();

  // Build a canonical available tokens list from the hook (SOL + SPL tokens)
  const availableCryptos: Crypto[] = useMemo(() => {
    const out: Crypto[] = [];

    // Native SOL
    if (typeof solBalance === "number" && solBalance > 0) {
      const usdPrice = (bySymbol["SOL"]?.usdPrice ?? (prices["SOL"]?.price ?? null)) as number | null;
      out.push({
        id: "SOL_NATIVE",
        name: "Solana",
        symbol: "SOL",
        icon: imgSOL,
        balance: solBalance.toString(),
        uiAmount: solBalance,
        price: typeof usdPrice === "number" ? usdPrice : 0,
      });
    }

    // SPL tokens discovered by the hook
    for (const t of walletTokens || []) {
      const symbol = t.tokenSymbol ?? t.mint;
      const name = t.tokenName ?? symbol;
      const ui = typeof t.uiAmount === "number" ? t.uiAmount : (Number(t.amountRaw || 0) / Math.pow(10, t.decimals || 0));
      // price resolution: try bySymbol -> pyth prices object
      const pythEntry = (bySymbol as any)[symbol];
      const priceFromBySymbol = pythEntry?.usdPrice ?? pythEntry?.usdPrice; // already computed in hook
      const priceFromPyth = (prices && (prices as any)[symbol]) ? (prices as any)[symbol].price : undefined;
      const price = typeof priceFromBySymbol === "number" ? priceFromBySymbol : (typeof priceFromPyth === "number" ? priceFromPyth : 0);

      out.push({
        id: t.mint,
        name,
        symbol,
        icon: t.tokenIcon ?? undefined,
        balance: ui != null ? ui.toString() : "0",
        uiAmount: ui,
        price,
      });
    }

    // if hook returned nothing, fall back to static list so UI remains usable
    if (out.length === 0) {
      return fallbackCryptos;
    }

    // add common stablecoins if not present (USDT/USDC/BTC) — optional but useful UX
    const ensure = (symbol: string, fallback: Crypto) => {
      if (!out.find((c) => c.symbol === symbol)) out.push(fallback);
    };
    ensure("USDT", fallbackCryptos[0]);
    ensure("USDC", fallbackCryptos[1]);
    

    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solBalance, walletTokens, prices, bySymbol, balancesLoading]);

  // initialize selectedCrypto when modal opens or availableCryptos changes
  useEffect(() => {
    if (!isOpen) return;
    if (!selectedCrypto && availableCryptos.length > 0) {
      setSelectedCrypto(availableCryptos[0]);
    }
    // if the selected token no longer exists (account changed), pick first
    if (selectedCrypto && !availableCryptos.find((c) => c.id === selectedCrypto.id)) {
      setSelectedCrypto(availableCryptos[0] ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, availableCryptos]);

  const numericAmount = useMemo(() => {
    const n = parseFloat((amount || "").replace(/,/g, "")) || 0;
    return n;
  }, [amount]);

  const usdValue = useMemo(() => {
    if (!selectedCrypto) return 0;
    return numericAmount * (selectedCrypto.price || 0);
  }, [numericAmount, selectedCrypto]);

  const fiatValue = useMemo(() => {
    return usdValue * (fxRates[selectedFiat] || 1);
  }, [usdValue, selectedFiat]);

  const handleAmountContinue = () => {
    if (!amount || numericAmount <= 0) {
      alert("Please enter a valid amount");
      return;
    }
    if (!selectedBank) {
      alert("Please select a bank");
      return;
    }
    if (!accountNumber || accountNumber.length < 6) {
      alert("Please enter a valid account number");
      return;
    }
    setStep("review");
  };

  const handleReviewConfirm = () => {
    const amountValue = numericAmount;
    const fee = amountValue * 0.01; // 1% fee
    const cryptoValue = selectedCrypto ? amountValue / (selectedCrypto.price || 1) : amountValue;
    const conversionRate = selectedCrypto ? selectedCrypto.price : 1.0;
    const totalDeduction = amountValue + fee;
    const fiatRate = fxRates[selectedFiat] || 1;
    const fiatReceive = amountValue * fiatRate;

    setWithdrawalData({
      accountNumber,
      bank: selectedBank,
      fiat: selectedFiat,
      crypto: selectedCrypto,
      amount: amountValue,
      cryptoAmount: cryptoValue,
      fee,
      conversionRate,
      totalDeduction,
      fiatReceive,
      estimatedArrival: "1-2 business days",
    });

    setStep("processing");
    setTimeout(() => {
      setStep("success");
    }, 3000);
  };

  const handleSuccessClose = () => {
    setStep("form");
    setSelectedCrypto(null);
    setSelectedFiat("NGN");
    setAccountNumber("");
    setAmount("");
    setWithdrawalData(null);
    onClose();
  };

  // close resets minor UI but keep modal controlled externally
  const handleClose = () => {
    setStep("form");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/8">
          <h2 className="text-lg font-semibold text-[#d8e1f2]">Withdraw Funds</h2>
        </div>

        <div className="pt-5 max-h-[70vh] overflow-auto">
          {/* FORM STEP */}
          {step === "form" && (
            <div className="flex flex-col gap-5">
              <div>
                <p className="text-sm text-[#9a9a9a] mt-1">Choose crypto, destination currency and enter account</p>
              </div>

              <div className="flex flex-col gap-4">
                {/* You'll send */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#9a9a9a]">You'll send</span>
                  </div>

                  <div className="flex relative items-center gap-3 p-3 bg-[#141414] border border-white/8 rounded-lg">
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-2xl font-extrabold text-[#d8e1f2] placeholder:text-white/40"
                    />

                    <div className="flex absolute right-2 items-center gap-2 px-3 py-2 bg-white/5 border border-white/8 rounded-md">
                      <img
                        src={selectedCrypto?.icon ?? imgUSDT}
                        alt={selectedCrypto?.symbol ?? "TOKEN"}
                        className="w-6 h-6 rounded-full"
                      />
                      <select
                        className="bg-transparent outline-none text-sm font-semibold text-[#d8e1f2] pr-2"
                        value={selectedCrypto?.id ?? ""}
                        onChange={(e) => {
                          const found = availableCryptos.find((c) => c.id === e.target.value);
                          if (found) setSelectedCrypto(found);
                        }}
                      >
                        {availableCryptos.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.symbol}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#9a9a9a]">
                    <div>~ ${usdValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    <div className="text-xs text-[#9a9a9a]">Balance: {selectedCrypto?.uiAmount ?? selectedCrypto?.balance ?? "0"} {selectedCrypto?.symbol}</div>
                  </div>
                </div>

                {/* You'll receive */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#9a9a9a]">You'll receive</span>
                    <span className="text-xs px-2 py-1 rounded-full bg-white/6 text-[#c0c0c0] text-[11px] font-semibold">Locked</span>
                  </div>

                  <div className="flex relative items-center gap-3 p-3 bg-[#141414] border border-white/8 rounded-lg">
                    <input
                      type="text"
                      value={fiatValue ? fiatValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                      readOnly
                      className="flex-1 bg-transparent outline-none max-sm:text-xl text-2xl font-extrabold text-[#d8e1f2] placeholder:text-white/40"
                    />

                    <div className="flex absolute right-2  items-center gap-2 px-3 py-2 bg-white/5 border border-white/8 rounded-md">
                      <select
                        className="bg-transparent outline-none text-sm font-semibold text-[#d8e1f2] pr-2"
                        value={selectedFiat}
                        onChange={(e) => setSelectedFiat(e.target.value)}
                      >
                        {fiats.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* <div className="text-xs text-[#9a9a9a]">Min. 0.00 {selectedFiat}</div> */}
                </div>

                {/* Bank + Account */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-[#9a9a9a] mb-2">Destination bank</label>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/8 rounded-md w-fit">
                          <select
                            className="bg-transparent outline-none text-sm font-semibold text-[#d8e1f2] pr-2 w-full"
                            value={selectedBank}
                            onChange={(e) => setSelectedBank(e.target.value)}
                          >
                            <option value="">Select bank</option>
                            {(banksByFiat[selectedFiat] || []).map((b) => (
                              <option key={b} value={b}>{b}</option>
                            ))}
                          </select>
                        </div>

                        <input
                          type="text"
                          placeholder="Account number"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value)}
                          className="flex-1 bg-transparent border border-white/8 rounded-md px-3 py-2 text-[#d8e1f2] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button
                className={`w-full py-3 rounded-lg max-sm:text-xs font-semibold text-white transition ${!selectedCrypto || !amount || numericAmount <= 0 || !selectedBank || !accountNumber ? "opacity-50 cursor-not-allowed bg-[#5b8fff]" : "bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] border border-[rgba(74,112,224,0.3)]"}`}
                onClick={handleAmountContinue}
                disabled={!selectedCrypto || !amount || numericAmount <= 0 || !selectedBank || !accountNumber}
              >
                Review Withdrawal
              </button>
            </div>
          )}

          {/* REVIEW STEP */}
          {step === "review" && (
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#d8e1f2]">Review Withdrawal</h3>
                <p className="text-sm text-[#9a9a9a] mt-1">Review fees and conversion details</p>
              </div>

              <div className="bg-[#1a1a1a] border border-white/8 rounded-md p-4 flex flex-col gap-4">
                <div>
                  <div className="text-xs text-[#9a9a9a] uppercase tracking-wide">Destination</div>
                  <div className="text-sm text-[#d8e1f2] mt-1">{selectedFiat} • {selectedBank} • {accountNumber}</div>
                </div>

                {selectedCrypto && (
                  <div>
                    <div className="text-xs text-[#9a9a9a] uppercase tracking-wide mt-2">Cryptocurrency</div>
                    <div className="flex items-center gap-3 mt-2 text-[#d8e1f2] font-semibold">
                      <img src={selectedCrypto.icon ?? imgUSDT} alt={selectedCrypto.symbol} className="w-6 h-6 rounded-full" />
                      <span>{selectedCrypto.name} ({selectedCrypto.symbol})</span>
                    </div>
                  </div>
                )}

                <div className="h-px bg-white/8 my-2" />

                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-sm text-[#9a9a9a]">
                    <span>Amount</span>
                    <span className="text-[#d8e1f2]">{selectedCrypto ? `${numericAmount} ${selectedCrypto.symbol}` : `$${numericAmount.toFixed(2)}`}</span>
                  </div>

                  {selectedCrypto && (
                    <div className="flex justify-between text-sm text-[#9a9a9a]">
                      <span>USD Value</span>
                      <span className="text-[#d8e1f2]">${(numericAmount * selectedCrypto.price).toFixed(2)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-sm text-[#9a9a9a]">
                    <span>You Receive</span>
                    <span className="text-[#d8e1f2]">{selectedFiat} {(withdrawalData?.fiatReceive || fiatValue).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>

                  <div className="flex justify-between text-sm text-[#9a9a9a]">
                    <span>Withdrawal Fee (1%)</span>
                    <span className="text-[#d8e1f2]">
                      {selectedCrypto ? `${(numericAmount * 0.01).toFixed(3)} ${selectedCrypto.symbol}` : `$${(numericAmount * 0.01).toFixed(2)}`}
                    </span>
                  </div>

                  {selectedCrypto && (
                    <div className="flex justify-between text-sm text-[#9a9a9a]">
                      <span>Conversion Rate</span>
                      <span className="text-[#d8e1f2]">1 {selectedCrypto.symbol} = ${selectedCrypto.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</span>
                    </div>
                  )}

                  <div className="h-px bg-white/8 my-2" />

                  <div className="flex justify-between text-sm font-bold text-[#5b8fff]">
                    <span>Total Deduction</span>
                    <span>
                      {selectedCrypto
                        ? `${((numericAmount * 1.01)).toFixed(2)} ${selectedCrypto.symbol} ($${(((numericAmount * 1.01) * selectedCrypto.price)).toFixed(2)})`
                        : `$${((numericAmount * 1.01)).toFixed(2)}`
                      }
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 md:mt-3 bg-[rgba(74,112,224,0.08)] p-3 rounded-md text-sm text-[#9a9a9a]">
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" className="text-[#5b8fff]">
                    <path d="M10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18Z" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M10 6V10M10 14H10.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  <span>Funds will arrive in 1-2 business days</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button className="flex-1 py-2 max-sm:text-xs rounded-lg bg-white/5 border border-white/8 text-[#d8e1f2] font-semibold" onClick={() => setStep("form")}>Back</button>
                <button className="flex-1 py-2 max-sm:text-xs rounded-lg bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white font-semibold" onClick={handleReviewConfirm}>Confirm Withdrawal</button>
              </div>
            </div>
          )}

          {/* PROCESSING STEP */}
          {step === "processing" && (
            <div className="flex flex-col items-center text-center py-8 gap-4">
              <div className="w-20 h-20 flex items-center justify-center">
                <div className="w-16 h-16 rounded-full border-4 border-[rgba(74,112,224,0.2)] border-t-[rgba(91,143,255,1)] animate-spin" />
              </div>
              <h3 className="text-lg font-semibold text-[#d8e1f2]">Processing Withdrawal</h3>
              <p className="text-sm text-[#9a9a9a]">Please wait while we process your withdrawal...</p>
            </div>
          )}

          {/* SUCCESS STEP */}
          {step === "success" && withdrawalData && (
            <div className="flex flex-col items-center text-center py-4 gap-4">
              <div className="w-16 h-16">
                <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="mx-auto">
                  <defs>
                    <linearGradient id="successGradientWithdraw" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#00d37b" />
                      <stop offset="100%" stopColor="#00a85f" />
                    </linearGradient>
                  </defs>
                  <circle cx="32" cy="32" r="32" fill="url(#successGradientWithdraw)"/>
                  <path d="M20 32L28 40L44 24" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>

              <h3 className="text-lg font-semibold text-[#d8e1f2]">Withdrawal Successful!</h3>
              <p className="text-sm text-[#9a9a9a]">Your withdrawal has been processed successfully</p>

              <div className="w-full bg-[#1a1a1a] border border-white/8 rounded-md p-4 flex flex-col gap-3 mt-2">
                <div className="flex justify-between text-sm text-[#d8e1f2]">
                  <span>Amount</span>
                  <span>
                    {withdrawalData.crypto
                      ? `${withdrawalData.cryptoAmount.toFixed(6)} ${withdrawalData.crypto.symbol}`
                      : `$${withdrawalData.amount.toFixed(2)}`
                    }
                  </span>
                </div>

                <div className="flex justify-between text-sm text-[#d8e1f2]">
                  <span>Received</span>
                  <span>{withdrawalData.fiat} {withdrawalData.fiatReceive.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} • {withdrawalData.accountNumber}</span>
                </div>

                {withdrawalData.crypto && (
                  <div className="flex justify-between text-sm text-[#d8e1f2]">
                    <span>USD Value</span>
                    <span>${(withdrawalData.cryptoAmount * withdrawalData.crypto.price).toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-sm text-[#d8e1f2]">
                  <span>Estimated Arrival</span>
                  <span>{withdrawalData.estimatedArrival}</span>
                </div>
              </div>

              <button className="w-full py-2 rounded-lg bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white font-semibold mt-3" onClick={handleSuccessClose}>
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

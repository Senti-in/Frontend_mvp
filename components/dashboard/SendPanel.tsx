// src/components/SendModal.tsx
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
import { useSendTransaction } from "@/hooks/useSendTransaction";
import { shortenAddress } from "@/lib/helpers";
import Button from "../Button";
import { useTransactions } from "@/context/TransactionsContext";


type LocalToken = {
  id: string;
  name: string;
  symbol: string;
  icon: string;
  balance: string;
  uiAmount: number;
  price?: number;
};

export default function SendModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const {
    solBalance,
    tokens: splTokens,
    loading: balancesLoading,
    refresh,
    bySymbol,
  } = useWalletBalancesRealtime();

  const { send, loading: sendLoading, error: sendError } = useSendTransaction();

  const {refresh: refreshTxn } = useTransactions();

  const availableTokens = useMemo<LocalToken[]>(() => {
    const mapped: LocalToken[] = [];
    const getPriceForSymbol = (sym?: string) => {
      if (!sym) return 0;
      const key = sym.toUpperCase();
      const entry = (bySymbol as any)?.[key];
      const p = entry?.usdPrice ?? 0;
      return typeof p === "number" ? p : 0;
    };

    if (typeof solBalance === "number" && solBalance > 0) {
      mapped.push({
        id: "SOL",
        name: "Solana",
        symbol: "SOL",
        icon: imgSOL,
        balance: solBalance.toLocaleString(undefined, { maximumFractionDigits: 6 }),
        uiAmount: solBalance,
        price: getPriceForSymbol("SOL"),
      });
    }

    for (const t of splTokens) {
      const symbol = (t.tokenSymbol ?? t.mint ?? "").toString();
      const ui = typeof t.uiAmount === "number" ? t.uiAmount : 0;
      if (!ui || ui <= 0) continue;

      let icon = imgCryptocurrencyColorBtc;
      if (symbol.toUpperCase() === "USDT") icon = imgUSDT;
      else if (symbol.toUpperCase() === "USDC") icon = imgUSDC;
      else if (symbol.toUpperCase() === "SOL") icon = imgSOL;

      mapped.push({
        id: symbol.toUpperCase(),
        name: t.tokenName ?? symbol,
        symbol,
        icon,
        balance: ui.toLocaleString(undefined, { maximumFractionDigits: 6 }),
        uiAmount: ui,
        price: getPriceForSymbol(symbol),
      });
    }

    return mapped;
  }, [solBalance, splTokens, bySymbol]);

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [recipientAddress, setRecipientAddress] = useState<string>("");
  const [selectedToken, setSelectedToken] = useState<LocalToken | null>(null);
  const [amount, setAmount] = useState<string>("");
  const [gasFee, setGasFee] = useState<string>("0.0012");
  const [transactionHash, setTransactionHash] = useState<string>("");
  const [isProcessingLocal, setIsProcessingLocal] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);

  /**
   * FIX: Only set selectedToken when it is missing or no longer available.
   * This avoids clobbering the user's selection while still keeping data
   * in-sync when token list changes (e.g. after refresh).
   */
  useEffect(() => {
    if (!selectedToken) {
      if (availableTokens.length > 0) setSelectedToken(availableTokens[0]);
      else setSelectedToken(null);
      return;
    }

    const stillThere = availableTokens.find((t) => t.id === selectedToken.id);
    if (!stillThere) {
      // previously selected token is gone -> pick first available
      setSelectedToken(availableTokens[0] ?? null);
    } else {
      // token still present: update object only if identity changed (avoid resetting user choice)
      if (stillThere !== selectedToken && stillThere.id !== selectedToken.id) {
        setSelectedToken(stillThere);
      }
    }
  }, [availableTokens, selectedToken]);

  const canProceedToReview = useMemo(() => {
    if (!selectedToken) return false;
    const amt = parseFloat(amount || "0");
    if (!recipientAddress || !amt || amt <= 0) return false;
    if (amt > (selectedToken.uiAmount || 0)) return false;
    return true;
  }, [selectedToken, amount, recipientAddress]);

  const resetAndClose = () => {
    setCurrentStep(1);
    setRecipientAddress("");
    setAmount("");
    setTransactionHash("");
    setIsProcessingLocal(false);
    setSelectedToken(availableTokens[0] ?? null);
    onClose();
  };

  const resetFlow = () => {
    setCurrentStep(1);
    setRecipientAddress("");
    setAmount("");
    setTransactionHash("");
    setIsProcessingLocal(false);
    setCopied(false);
  };

  const handleMax = () => {
    if (!selectedToken) return;
    setAmount(String(selectedToken.uiAmount));
  };

  const copyTxHash = async () => {
    if (!transactionHash) return;
    try {
      await navigator.clipboard.writeText(transactionHash);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleSendConfirm = async () => {
    if (!selectedToken) return;
    const amt = parseFloat(amount || "0");
    if (!recipientAddress || !amt || amt <= 0) return;

    let tokenParam: "SOL" | "USDC" | "USDT";
    const sym = (selectedToken.symbol ?? selectedToken.id ?? "").toString().toUpperCase();
    if (sym === "SOL") tokenParam = "SOL";
    else if (sym === "USDC") tokenParam = "USDC";
    else if (sym === "USDT") tokenParam = "USDT";
    else {
      alert("Only SOL, USDC and USDT sending is supported by the backend at the moment.");
      return;
    }

    setCurrentStep(3);
    setIsProcessingLocal(true);

    try {
      const res = await send({
        token: tokenParam,
        amount: amt,
        recipient: recipientAddress,
      });

      if (res?.success) {
        setTransactionHash(res.txid ?? "");
        setCurrentStep(4);
        refreshTxn()
        await refresh();
      } else {
        const msg = res?.error ?? "Transaction failed";
        alert(msg);
        setCurrentStep(2);
      }
    } catch (err: any) {
      console.error("send error", err);
      alert(err?.message ?? "Send failed");
      setCurrentStep(2);
    } finally {
      setIsProcessingLocal(false);
      try {
        await refresh();
      } catch {}
    }
  };

  const handleNext = async () => {
    if (currentStep === 1) {
      if (!canProceedToReview) return;
      setCurrentStep(2);
      return;
    }
    if (currentStep === 2) {
      await handleSendConfirm();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep((s) => s - 1);
  };

  const amountUsd = useMemo(() => {
    const p = selectedToken?.price ?? 0;
    const amt = parseFloat(amount || "0");
    if (!amt || !p) return 0;
    return amt * p;
  }, [selectedToken, amount]);

  const balanceUsd = useMemo(() => {
    const p = selectedToken?.price ?? 0;
    const ui = selectedToken?.uiAmount ?? 0;
    if (!ui || !p) return 0;
    return ui * p;
  }, [selectedToken]);

  return (
    <Modal isOpen={isOpen} onClose={resetAndClose}>
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <h2 className="text-[22px] font-bold leading-7 text-[#d8e1f2] m-0">Send</h2>
        </div>

        <div className="pt-6 pb-6 px-0 max-h-[72vh] overflow-auto">
          {availableTokens.length === 0 && (
            <div className="flex flex-col gap-4 items-center text-center py-8">
              <p className="text-sm text-[#9a9a9a]">
                No tokens available to send. Please deposit funds or unlock a wallet
                with balances.
              </p>
              <button
                onClick={() => refresh()}
                className="py-2 px-4 rounded-md bg-[rgba(74,112,224,0.12)] border border-[rgba(74,112,224,0.22)] text-[#5b8fff] font-semibold"
              >
                Refresh Balances
              </button>
            </div>
          )}

          {availableTokens.length > 0 && currentStep === 1 && (
            <div className="flex flex-col gap-6">
              <p className="text-sm text-[#9a9a9a]">Enter recipient address and amount</p>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-[#9a9a9a]">Recipient Address</label>
                <input
                  type="text"
                  placeholder="0x... or username"
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  className="w-full px-4 py-3 bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-lg text-[#d8e1f2] outline-none focus:border-[rgba(74,112,224,0.6)] focus:ring-0"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-[#9a9a9a]">Amount</label>

                <div className="flex items-center gap-3 p-4 bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-xl">
                  <input
                    type="number"
                    step="any"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="flex-1 bg-transparent outline-none max-sm:text-2xl text-3xl font-extrabold text-[#d8e1f2] min-w-0"
                  />

                  <div className="flex items-center gap-2 px-3 py-2 bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] rounded-md">
                    <img src={selectedToken?.icon ?? imgCryptocurrencyColorBtc} alt={selectedToken?.symbol ?? "TOKEN"} className="w-6 h-6 rounded-full" />

                    {/*
                      Controlled select:
                      - value is selectedToken?.id || "" (so it always reflects selection)
                      - onChange finds token by id and sets selectedToken
                    */}
                    <select
                      value={selectedToken?.id ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const t = availableTokens.find((tok) => tok.id === val) ?? null;
                        // only set when found
                        if (t) setSelectedToken(t);
                      }}
                      className="bg-transparent text-sm font-semibold text-[#d8e1f2] outline-none"
                    >
                      {availableTokens.map((tok) => (
                        <option key={tok.id} value={tok.id}>
                          {tok.symbol}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {amount && parseFloat(amount) > 0 && (
                  <div className="text-sm text-[#9a9a9a]">
                    ≈ ${amountUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                )}

                <div className="flex items-center justify-between mt-2">
                  <div className="text-sm text-[#9a9a9a]">
                    Balance: {selectedToken ? `${selectedToken.balance} ${selectedToken.symbol} (${balanceUsd > 0 ? `~$${balanceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "~$0.00"})` : "-"}
                  </div>
                  <button
                    onClick={handleMax}
                    className="px-3 py-1 rounded-md bg-[rgba(74,112,224,0.15)] border border-[rgba(74,112,224,0.25)] text-[#5b8fff] font-semibold text-sm hover:bg-[rgba(74,112,224,0.2)]"
                  >
                    MAX
                  </button>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={handleBack} className="flex-1 py-3 rounded-xl bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] text-[#d8e1f2] font-semibold max-sm:text-xs">Back</button>

                <button onClick={handleNext} disabled={!canProceedToReview} className={`max-sm:text-xs flex-1 py-3 rounded-xl font-semibold text-white transition ${!canProceedToReview ? "opacity-50 cursor-not-allowed bg-[#5b8fff]" : "bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] border border-[rgba(74,112,224,0.3)] shadow-[0_8px_30px_rgba(74,112,224,0.12)]"}`}>Review</button>
              </div>
            </div>
          )}

          {/* Step 2 - Review */}
          {currentStep === 2 && (
            <div className="flex flex-col gap-6">
              <div>
                <h3 className="text-lg font-semibold text-[#d8e1f2]">
                  Review & Confirm
                </h3>
                <p className="text-sm text-[#9a9a9a] mt-1">
                  Please review all details before confirming
                </p>
              </div>

              <div className="bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-xl p-4 flex flex-col gap-4">
                <div>
                  <div className="text-xs text-[#9a9a9a] uppercase">To</div>
                  <div className="text-sm text-[#d8e1f2] break-all mt-1">
                    {shortenAddress(recipientAddress)}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#9a9a9a] uppercase">Amount</div>
                  <div className="text-lg sm:text-xl font-bold text-[#d8e1f2] mt-1">
                    {amount} {selectedToken?.symbol}{" "}
                    <span className="text-sm font-medium text-[#9a9a9a]">(~${amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})</span>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#9a9a9a] uppercase">
                    Network Fee
                  </div>
                  <div className="text-sm text-[#d8e1f2] mt-1">{gasFee} SOL</div>
                </div>

                {sendError && (
                  <div className="text-sm text-red-400">Error: {sendError}</div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="flex-1 py-3 rounded-xl bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] text-[#d8e1f2] font-semibold max-sm:text-xs"
                >
                  Back
                </button>
                <button
                  onClick={handleNext}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white font-semibold max-sm:text-xs"
                >
                  {sendLoading || isProcessingLocal ? "Sending..." : "Confirm Transaction"}
                </button>
              </div>
            </div>
          )}

          {/* Step 3 - Processing */}
          {currentStep === 3 && (
            <div className="flex flex-col items-center text-center py-8 gap-4">
              <div className="mb-6">
                <svg
                  width="72"
                  height="72"
                  viewBox="0 0 60 60"
                  fill="none"
                >
                  <circle
                    cx="30"
                    cy="30"
                    r="26"
                    stroke="rgba(74, 112, 224, 0.18)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="30"
                    cy="30"
                    r="26"
                    stroke="#4a70e0"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="163.36"
                    strokeDashoffset="81.68"
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      values="163.36;0;163.36"
                      dur="1.5s"
                      repeatCount="indefinite"
                    />
                  </circle>
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[#d8e1f2]">
                Processing Transaction
              </h3>
              <p className="text-sm text-[#9a9a9a]">
                Please wait while we process your transaction...
              </p>
            </div>
          )}

          {/* Step 4 - Success */}
          {currentStep === 4 && (
            <div className="flex flex-col items-center text-center py-6 gap-4">
              <div className="mb-3">
                <svg width="72" height="72" viewBox="0 0 60 60" fill="none">
                  <circle cx="30" cy="30" r="30" fill="#10b981" />
                  <path
                    d="M20 30L27 37L40 24"
                    stroke="#fff"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <h3 className="text-lg font-semibold text-[#d8e1f2]">
                Transaction Successful!
              </h3>
              <p className="text-sm text-[#9a9a9a]">
                Your transaction has been confirmed
              </p>

              <div className="w-full bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-xl p-4 mt-2">
                <div className="flex max-sm:flex-col gap-2 items-center justify-between mb-3">
                  <div className="text-xs text-[#9a9a9a]">Transaction Hash</div>
                  <div className="flex items-center gap-3">
                    <div className="text-sm text-[#d8e1f2] font-medium">
                      {transactionHash
                        ? `${transactionHash.substring(0, 10)}...${transactionHash.substring(
                            transactionHash.length - 8
                          )}`
                        : "-"}
                    </div>

                    <button
                      onClick={copyTxHash}
                      className="p-2 rounded-md text-[#d8e1f2] hover:bg-[rgba(255,255,255,0.02)]"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M5.33333 9.33333H4C3.26362 9.33333 2.66667 8.73638 2.66667 8V4C2.66667 3.26362 3.26362 2.66667 4 2.66667H8C8.73638 2.66667 9.33333 3.26362 9.33333 4V5.33333M12 6.66667H8C7.26362 6.66667 6.66667 7.26362 6.66667 8V12C6.66667 12.7364 7.26362 13.3333 8 13.3333H12C12.7364 13.3333 13.3333 12.7364 13.3333 12V8C13.3333 7.26362 12.7364 6.66667 12 6.66667Z"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>

                    {copied && <span className="text-xs text-green-400">Copied</span>}
                  </div>
                </div>

                <a
                  href={
                    transactionHash
                      ? `https://explorer.solana.com/tx/${transactionHash}?cluster=devnet`
                      : "#"
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center mt-2 py-2 rounded-md bg-[rgba(74,112,224,0.12)] border border-[rgba(74,112,224,0.22)] text-[#5b8fff] font-semibold"
                >
                  View on Explorer
                </a>

              </div>
              
              <Button text="Send again" onClick={resetFlow} color="blue" otherstyles="w-full"/>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

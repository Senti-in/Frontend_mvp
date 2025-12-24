// src/components/ReceiveModal.tsx
"use client";
import React, { useMemo, useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import Modal from "@/components/ui/Modal";
import { useWalletContext } from "@/context/WalletContext";
import {
  imgUSDT,
  imgUSDC,
  imgSOL,
  imgCryptocurrencyColorBtc,
} from "@/constants/images";

type Token = { id: string; name: string; symbol: string; icon: string };

export default function ReceivePanel({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { pubKey } = useWalletContext();
  const [selectedToken, setSelectedToken] = useState<string>("usdt");
  const [copied, setCopied] = useState(false);

  // Clear copied indicator if the modal closes or after timeout
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const tokens: Token[] = [
    { id: "usdt", name: "USDT", symbol: "USDT", icon: imgUSDT },
    { id: "usdc", name: "USDC", symbol: "USDC", icon: imgUSDC },
    { id: "sol", name: "SOL", symbol: "SOL", icon: imgSOL },
  ];

  // Use the wallet's pubKey (base58) for all tokens; if not available, fallback to a short placeholder
  const currentAddress = pubKey ?? "No wallet connected";

  const currentToken = tokens.find((t) => t.id === selectedToken) ?? tokens[0];

  // For the pill calculation (mirrors your original CSS calc)
  const pillStyle = useMemo(() => {
    const length = tokens.length;
    const idx = Math.max(0, tokens.findIndex((t) => t.id === selectedToken));
    const widthCalc = `calc((100% - 28px) / ${length})`;
    const leftCalc = `calc(6px + ${idx} * (${widthCalc} + 8px))`;
    return {
      width: widthCalc,
      left: leftCalc,
    } as React.CSSProperties;
  }, [selectedToken, tokens]);

  const handleCopyAddress = async () => {
    if (!pubKey) return;
    try {
      await navigator.clipboard.writeText(pubKey);
      setCopied(true);
    } catch (e) {
      console.warn("copy failed", e);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="w-full max-w-md">
        {/* Header */}
        <div
          className="flex items-start justify-between px-0 pb-4 border-b"
          style={{ borderColor: "rgba(255,255,255,0.08)" }}
        >
          <div className="flex-1">
            <h2 className="text-[22px] leading-7 font-bold text-[#d8e1f2] m-0">
              Receive {currentToken.symbol}
            </h2>
            <p className="text-sm text-[#9a9a9a] mt-1">
              Share your wallet address or QR code
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="pt-4 pb-4 px-0 max-h-[72vh] overflow-auto flex flex-col gap-8 items-center">
          {/* Token selector */}
          <div className="relative w-full">
            <div className="flex gap-2 w-full justify-center p-1 bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-xl shadow-sm">
              {/* animated pill (absolute) */}
              <div
                className="absolute top-1.5 h-[calc(100%-12px)] rounded-lg z-0"
                style={{
                  ...pillStyle,
                  background: "linear-gradient(135deg,#4a70e0 0%,#5b8fff 100%)",
                  boxShadow:
                    "0 4px 16px rgba(74, 112, 224, 0.4), 0 0 0 1px rgba(255,255,255,0.2) inset",
                  border: "1px solid rgba(255,255,255,0.15)",
                  transition:
                    "left 0.3s cubic-bezier(0.4,0,0.2,1), width 0.3s cubic-bezier(0.4,0,0.2,1)",
                }}
                aria-hidden
              />
              {tokens.map((token) => {
                const active = token.id === selectedToken;
                return (
                  <button
                    key={token.id}
                    onClick={() => setSelectedToken(token.id)}
                    className={`relative cursor-pointer z-10 flex-1 min-h-[30px] flex items-center justify-center px-6 py-3 rounded-lg text-xs font-medium transition ${
                      active
                        ? "text-white font-semibold"
                        : "text-[rgba(255,255,255,0.7)] hover:text-white"
                    }`}
                  >
                    {token.symbol}
                  </button>
                );
              })}
            </div>
          </div>

          {/* QR Code container */}
          <div
            className="p-8 rounded-xl bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] flex items-center justify-center transition-transform"
            style={{
              boxShadow: "0 0 4.2px 0 rgba(0,0,0,0.02)",
            }}
          >
            <div
              className="p-6 rounded-lg"
              style={{
                background: "rgba(255,255,255,0.98)",
                WebkitBackdropFilter: "blur(10px)",
                backdropFilter: "blur(10px)",
                boxShadow:
                  "0 4px 16px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.05) inset",
                borderRadius: 12,
              }}
            >
              <QRCodeSVG
                value={pubKey ?? ""}
                size={200}
                bgColor="#ffffff"
                fgColor="#000000"
                level="H"
              />
            </div>
          </div>

          {/* Address section */}
          <div className="w-full flex flex-col gap-3">
            <div className="text-sm font-medium text-[#9a9a9a] text-left">
              Your {currentToken.symbol} Address
            </div>

            <div
              className="flex items-center gap-3 p-4 bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] rounded-xl transition-transform overflow-hidden relative"
              style={{ boxShadow: "0 0 4.2px 0 rgba(0,0,0,0.02)" }}
            >
              <div className="flex-1 text-sm font-medium text-[#d8e1f2] break-all leading-6">
                {currentAddress}
              </div>

              <div className="relative flex items-center gap-2">
                {/* Copy button */}
                <button
                  onClick={handleCopyAddress}
                  disabled={!pubKey}
                  className="relative cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center px-3 py-2 rounded-lg text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-transform"
                  style={
                    pubKey
                      ? {
                          background:
                            "linear-gradient(135deg,#4a70e0 0%,#5b8fff 100%)",
                          border: "1px solid rgba(74,112,224,0.3)",
                          boxShadow: "0 4px 16px rgba(74,112,224,0.3)",
                        }
                      : { background: "rgba(255,255,255,0.04)" }
                  }
                  aria-label={pubKey ? "Copy address" : "No address to copy"}
                >
                  {/* show check icon when copied, otherwise copy icon */}
                  {copied ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="pointer-events-none">
                      <path d="M20 6L9 17l-5-5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="pointer-events-none">
                      <path d="M5.33333 9.33333H4C3.26362 9.33333 2.66667 8.73638 2.66667 8V4C2.66667 3.26362 3.26362 2.66667 4 2.66667H8C8.73638 2.66667 9.33333 3.26362 9.33333 4V5.33333M12 6.66667H8C7.26362 6.66667 6.66667 7.26362 6.66667 8V12C6.66667 12.7364 7.26362 13.3333 8 13.3333H12C12.7364 13.3333 13.3333 12.7364 13.3333 12V8C13.3333 7.26362 12.7364 6.66667 12 6.66667Z" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </button>

                
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

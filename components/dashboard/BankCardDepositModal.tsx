// src/components/BankCardDepositModal.tsx
"use client";
import React, { useState } from "react";
import Modal from "@/components/ui/Modal";

type Partner = { id: string; name: string; logo: string };

export default function BankCardDepositModal({
  isOpen,
  onClose,
  method,
}: {
  isOpen: boolean;
  onClose: () => void;
  method?: "bank" | "card" | string | null;
}) {
  const [selectedCurrency, setSelectedCurrency] = useState<string>("USD");
  const [amount, setAmount] = useState<string>("");
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const currencies = ["USD", "EUR", "GBP", "JPY", "CAD", "AUD"];
  const paymentPartners: Partner[] = [
    { id: "ramp", name: "Ramp", logo: "R" },
    { id: "moonpay", name: "MoonPay", logo: "M" },
    { id: "transak", name: "Transak", logo: "T" },
  ];

  const symbolFor = (cur: string) =>
    cur === "USD" ? "$" : cur === "EUR" ? "€" : cur === "GBP" ? "£" : cur === "JPY" ? "¥" : cur === "CAD" ? "C$" : "A$";

  const handleContinue = () => {
    if (!amount || !selectedPartner) return;

    setIsProcessing(true);
    setTimeout(() => {
      alert(
        `Redirecting to ${paymentPartners.find((p) => p.id === selectedPartner)?.name} payment gateway...`
      );
      setIsProcessing(false);
      onClose();
    }, 1000);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      {/* Modal inner content container — note: Modal already provides outer wrapper */}
      <div className="w-full  max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-0 pb-3 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <h2 className="text-[20px] font-semibold text-[#d8e1f2] m-0">
            {method === "bank" ? "Bank Transfer Deposit" : "Card Deposit"}
          </h2>
          
        </div>

        {/* Body */}
        <div className="pt-3 max-h-[65vh] overflow-auto px-0">
          {/* Currency selection */}
          <div className="flex flex-col gap-4 mb-4">
            <label className="text-[13px] font-semibold text-[#d8e1f2] uppercase tracking-wide">Select Currency</label>
            <div className="grid grid-cols-3 gap-2">
              {currencies.map((cur) => (
                <button
                  key={cur}
                  onClick={() => setSelectedCurrency(cur)}
                  className={`py-2 px-3 rounded-md text-sm font-semibold transition ${
                    selectedCurrency === cur
                      ? "bg-gradient-to-br from-[rgba(74,112,224,0.2)] to-[rgba(91,143,255,0.15)] text-[#5b8fff] border border-[rgba(74,112,224,0.4)]"
                      : "bg-[#1a1a1a] text-[#d8e1f2] border border-[rgba(255,255,255,0.08)] hover:bg-[#202020] hover:border-[rgba(74,112,224,0.3)]"
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div className="flex flex-col gap-4 mb-4">
            <label className="text-[13px] font-semibold text-[#d8e1f2] uppercase tracking-wide">Enter Amount</label>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)]">
              <span className="text-[18px] font-semibold text-[#9a9a9a]">{symbolFor(selectedCurrency)}</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex-1 bg-transparent outline-none text-[20px] font-extrabold text-[#d8e1f2] placeholder:text-white/40"
              />
            </div>
          </div>

          {/* Partners */}
          <div className="flex flex-col gap-4 mb-2">
            <label className="text-[13px] font-semibold text-[#d8e1f2] uppercase tracking-wide">Choose Payment Partner</label>
            <div className="flex flex-col gap-2">
              {paymentPartners.map((p) => {
                const active = selectedPartner === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPartner(p.id)}
                    className={`flex items-center gap-3 p-3 rounded-lg transition text-left ${
                      active
                        ? "bg-gradient-to-br from-[rgba(74,112,224,0.2)] to-[rgba(91,143,255,0.15)] border border-[rgba(74,112,224,0.4)]"
                        : "bg-[#1a1a1a] border border-[rgba(255,255,255,0.08)] hover:bg-[#202020] hover:border-[rgba(74,112,224,0.3)]"
                    }`}
                  >
                    <div className="w-10 max-sm:text-sm h-10 flex items-center justify-center rounded-md bg-[rgba(74,112,224,0.15)] border border-[rgba(74,112,224,0.3)] text-[#5b8fff] font-bold">
                      {p.logo}
                    </div>
                    <span className="font-semibold text-[#d8e1f2]">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-4">
          <button
            onClick={onClose}
            className="flex-1 py-3 max-sm:text-xs rounded-lg bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] text-[#d8e1f2] font-semibold hover:bg-[rgba(255,255,255,0.08)] transition"
          >
            Cancel
          </button>

          <button
            onClick={handleContinue}
            disabled={!amount || !selectedPartner || isProcessing}
            className={`flex-1 py-3 rounded-lg font-semibold text-white transition max-sm:text-xs ${
              !amount || !selectedPartner || isProcessing
                ? "opacity-50 cursor-not-allowed bg-[#5b8fff]"
                : "bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] hover:shadow-lg"
            }`}
          >
            {isProcessing ? "Processing..." : "Continue to Payment"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

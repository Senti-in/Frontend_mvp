"use client";

import React, { KeyboardEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { imgImageRemovebgPreview11 } from "@/constants/images";
import { useAuth } from "@/context/AuthContext";

type Suggestion = {
  text: string;
  action: "filter" | "suggest" | "info" | "invest" | "details" | "list";
  value?: string;
  vaultId?: string | number;
};

type InvestmentSuggestion = {
  vaultName: string;
  apy: string;
  risk: string;
  reason: string;
};

type Message =
  | {
      id: number | string;
      type: "user";
      text: string;
    }
  | {
      id: number | string;
      type: "lucy";
      text: string;
      suggestions?: Suggestion[];
      investmentSuggestion?: InvestmentSuggestion | null;
    }
  | {
      id: number | string;
      type: "system";
      text: string;
      action?: string;
      vaultId?: string | number;
    };

/* server response shape we expect (best-effort) */
type AIResponse = {
  response?: string;
  suggestions?: Suggestion[];
  investmentSuggestion?: InvestmentSuggestion | null;
};

/* -------------------------
   Quick suggestions (static)
   ------------------------- */

const quickSuggestions: Suggestion[] = [
  { text: "Show me low-risk vaults", action: "filter", value: "risk:low" },
  { text: "Best APY opportunities", action: "filter", value: "apy:high" },
  { text: "What should I invest in?", action: "suggest", value: "recommendation" },
  { text: "Explain Bitcoin staking", action: "info", value: "btc" },
];

/* -------------------------
   Helpers
   ------------------------- */

const fetchWithTimeout = async (input: RequestInfo, init?: RequestInit, timeout = 6000) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(input, { ...(init ?? {}), signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
};

/* -------------------------
   Component
   ------------------------- */

const LucyAIChat: React.FC = () => {
 const { user, token } = useAuth();
  const userId = (user && user.id )

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState<string>("");
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const hasMessages = messages.length > 0;

  const handleTransition = () => {
    setIsTransitioning(true);
    window.setTimeout(() => setIsTransitioning(false), 600);
  };

  const appendMessage = (m: Message) => setMessages((prev) => [...prev, m]);

  const handleSendWithTransition = (text: string) => {
    if (!hasMessages) handleTransition();
    handleSendMessage(text);
  };

  const handleSuggestionClick = (suggestion: Suggestion) => {
    if (!hasMessages) handleTransition();
    handleSendMessage(suggestion.text);
  };

  /**
   * Primary send function:
   * - append user's message
   * - try to call backend: POST http://localhost:8000/api/v1/chat/${userId}
   * - if backend returns a usable response -> append it
   * - on any error/failure -> fall back to generateLucyResponse (local)
   */
  const handleSendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMessage: Message = { id: Date.now(), type: "user", text: trimmed };
    appendMessage(userMessage);
    setInputValue("");
    setIsTyping(true);

    // small delay so UI updates & scroll
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);

    // Try backend first
    const endpoint = `http://localhost:8000/api/v1/chat/${userId}`
    let usedLocalFallback = false;

    try {
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ message: trimmed }),
        },
        100000
      );

      if (!res.ok) {
        // server returned non-2xx -> fallback
        console.warn("AI backend non-ok status:", res.status);
        usedLocalFallback = true;
      } else {
        // try parse json
        const data: AIResponse = await res.json().catch((e) => {
          console.warn("Failed parsing AI backend response", e);
          return null as any;
        });

        if (data && (typeof data.response === "string" && data.response.length > 0)) {
          const lucyMsg: Message = {
            id: Date.now() + 1,
            type: "lucy",
            text: data.response,
            suggestions: data.suggestions,
            investmentSuggestion: data.investmentSuggestion ?? null,
          };
          
          appendMessage(lucyMsg);
          setIsTyping(false);
          setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 120);
          return;
        } else {
          console.warn("AI backend returned empty/invalid data, falling back");
          usedLocalFallback = true;
        }
      }
    } catch (err) {
      console.warn("AI backend fetch failed, falling back to local generator", err);
      usedLocalFallback = true;
    }

    // fallback to built-in generator if backend failed / invalid
    if (usedLocalFallback) {
      // small simulated delay so UX stays consistent
      setTimeout(() => {
        const response = generateLucyResponse(trimmed);
        appendMessage(response);
        setIsTyping(false);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 120);
      }, 600);
    }
  };

  const generateLucyResponse = (userInput: string): Message => {
    const lower = userInput.toLowerCase();
    const base: any = {
      id: Date.now(),
      type: "lucy",
      text: "",
      suggestions: [] as Suggestion[],
      investmentSuggestion: null as InvestmentSuggestion | null,
    };

    if (lower.includes("low risk") || lower.includes("safe") || lower.includes("conservative")) {
      base.text =
        'I recommend the "Stable Yield Vault" or "Conservative Yield" vaults.\n\n• Low risk exposure\n• Stable returns (6.8% - 12.5% APY)\n• Capital preservation\n\nWould you like to invest in one?';
      base.investmentSuggestion = {
        vaultName: "Stable Yield Vault",
        apy: "12.5%",
        risk: "Low",
        reason: "Best risk-adjusted returns for stablecoin holders",
      };
      base.suggestions = [
        { text: "Invest in Stable Yield Vault", action: "invest", vaultId: "1" },
        { text: "Show more low-risk options", action: "filter", value: "risk:low" },
      ];
    } else if (lower.includes("high yield") || lower.includes("best apy") || lower.includes("maximum")) {
      base.text =
        'For maximum yields, I suggest "High Yield DeFi" vault:\n\n• 24.8% APY\n• Medium risk\n• ETH-based strategies\n\nThis vault actively farms across multiple DeFi protocols. Ready to invest?';
      base.investmentSuggestion = {
        vaultName: "High Yield DeFi",
        apy: "24.8%",
        risk: "Medium",
        reason: "Strong momentum with optimal risk-reward ratio",
      };
      base.suggestions = [
        { text: "Invest in High Yield DeFi", action: "invest", vaultId: "2" },
        { text: "Show me the details", action: "details", vaultId: "2" },
      ];
    } else if (lower.includes("recommend") || lower.includes("suggest") || lower.includes("what should")) {
      base.text =
        "Based on your portfolio and market conditions, I recommend:\n\n1. Stable Yield Vault (12.5% APY, Low Risk)\n2. High Yield DeFi (24.8% APY, Medium Risk)\n3. Solana Yield Farm (15.2% APY, Medium Risk)\n\nShall I help you allocate?";
      base.investmentSuggestion = {
        vaultName: "Stable Yield Vault",
        apy: "12.5%",
        risk: "Low",
        reason: "Best starting point for diversification",
      };
      base.suggestions = [
        { text: "Invest in Stable Yield Vault", action: "invest", vaultId: "1" },
        { text: "Show all recommendations", action: "list", value: "all" },
      ];
    } else if (lower.includes("bitcoin") || lower.includes("btc")) {
      base.text =
        'The "Bitcoin Staking" vault is perfect for Bitcoin holders:\n\n• 8.3% APY\n• Low risk\n• Institutional-grade security\n\nInterested?';
      base.investmentSuggestion = {
        vaultName: "Bitcoin Staking",
        apy: "8.3%",
        risk: "Low",
        reason: "Secure Bitcoin staking with proven security",
      };
      base.suggestions = [
        { text: "Invest in Bitcoin Staking", action: "invest", vaultId: "3" },
        { text: "View details", action: "details", vaultId: "3" },
      ];
    } else {
      base.text =
        "I can help with:\n\n• Finding vaults by risk level (Low/Medium/High)\n• Identifying the best APY opportunities\n• Portfolio diversification strategies\n• Investment recommendations\n\nWhat would you like to explore?";
      base.suggestions = [
        { text: "Show low-risk vaults", action: "filter", value: "risk:low" },
        { text: "Best APY options", action: "filter", value: "apy:high" },
        { text: "Get recommendations", action: "suggest", value: "recommendation" },
      ];
    }

    return base as Message;
  };

  const handleInvest = (vaultId?: string | number) => {
    const sys: Message = {
      id: Date.now(),
      type: "system",
      text: "Redirecting to vault details...",
      action: "openVault",
      vaultId,
    } as any;
    appendMessage(sys);
    setTimeout(() => window.dispatchEvent(new CustomEvent("openVault", { detail: { vaultId } })), 500);
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!hasMessages) handleTransition();
      handleSendMessage(inputValue);
    }
  };

  /* Display messages excluding system messages (same behaviour as before) */
  const displayMessages = messages.filter((m) => m.type !== "system");

  /* small helpers to animate dots in typing indicator: use tailwind's animate classes + small delays  */
  const TypingDots: React.FC = () => (
    <div className="flex gap-2">
      <span className="w-2 h-2 rounded-full bg-[#5b8fff] animate-[typing_1.4s_infinite]" style={{ animationDelay: "0s" }} />
      <span className="w-2 h-2 rounded-full bg-[#5b8fff] animate-[typing_1.4s_infinite]" style={{ animationDelay: "0.2s" }} />
      <span className="w-2 h-2 rounded-full bg-[#5b8fff] animate-[typing_1.4s_infinite]" style={{ animationDelay: "0.4s" }} />
      <style jsx>{`
        @keyframes typing {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
          30% { transform: translateY(-6px); opacity: 1; }
        }
      `}</style>
    </div>
  );

  /* -------------------------
     Render
     ------------------------- */

  return (
    <div className="w-full flex flex-col h-full relative overflow-y-auto">

      {!hasMessages ? (
        <div className={`flex flex-1 flex-col items-center h-full pb-5 md:pb-10 justify-end gap-12 px-3 lg:px-20 w-full mx-auto transition-all ${isTransitioning ? "opacity-60" : "opacity-100"}`}>
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="w-20 h-20 md:w-[100px] md;h-[100px] flex items-center rounded-full overflow-hidden border-4 border-[#4a70e040] shadow-[0_8px_32px_rgba(74,112,224,0.18)]">
              <Image src={imgImageRemovebgPreview11} alt="Lucy AI" width={100} height={100} className="object-cover" />
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-[#d8e1f2] to-[#9aa8d0]">Lucy AI</h1>
            <p className="text-xs md:text-sm text-[#9a9a9a]">Your Growth Assistant</p>
          </div>

          <div className={`grid gap-3 max-w-3xl w-full grid-cols-2 ${isTransitioning ? "opacity-0 -translate-y-3" : "opacity-100 translate-y-0"} transition-all duration-300`}>
            {quickSuggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => handleSendWithTransition(s.text)}
                className="text-left p-2 md:p-4 bg-[#1a1a1a] border border-[rgba(255,255,255,0.06)] rounded-xl text-[#d8e1f2] hover:bg-[#202020] transform transition hover:-translate-y-1"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 grid place-items-center rounded-md bg-[#4a70e033] text-[#5b8fff]">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3L13 8L8 13M3 8H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </span>
                  <span className="text-[10px] md:text-sm">{s.text}</span>
                </div>
              </button>
            ))}
          </div>

          <div className={`${isTransitioning ? "sticky bottom-0 w-full max-w-4xl" : "w-full max-w-4xl"}`}>
            <div className="flex items-center gap-3 p-2 md:p-4 bg-[#1a1a1a] border border-[rgba(255,255,255,0.06)] rounded-xl">
              <input
                className="flex-1 bg-transparent outline-none text-[#d8e1f2] max-sm:text-sm placeholder:text-[#9a9a9a] px-2"
                placeholder="Ask me anything about vaults, investments, or strategies..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendWithTransition(inputValue);
                  }
                }}
                aria-label="Ask Lucy anything"
              />
              <button
                onClick={() => handleSendWithTransition(inputValue)}
                disabled={!inputValue.trim()}
                className="px-4 py-2 rounded-lg bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white disabled:opacity-50"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M18 2L9 11M18 2L12 18L9 11M18 2L2 8L9 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col w-full max-w-6xl mx-auto h-full">
          {/* header */}
          <div className="flex items-center justify-center pb-1">
            {/* <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex justify-center items-center overflow-hidden border-2 border-[#4a70e033]">
                <Image src={imgImageRemovebgPreview11} alt="Lucy" width={48} height={48} />
              </div>
              <div>
                <div className="text-lg font-semibold text-[#d8e1f2]">Lucy AI</div>
                <div className="text-xs text-[#9a9a9a]">Your Yield Assistant</div>
              </div>
            </div> */}
          </div>

          {/* messages */}
          <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-2 md:p-6 flex flex-col gap-3 md:gap-6 min-h-0">
            {displayMessages.map((message) => (
              <div key={message.id} className={`flex gap-1 md:gap-4 ${message.type === "user" ? "flex-row-reverse" : "flex-row"} items-start`}>
                {message.type === "lucy" && (
                  <div className="w-8 h-8 rounded-full flex justify-center overflow-hidden border border-[#4a70e022]">
                    <Image src={imgImageRemovebgPreview11} alt="Lucy" width={32} height={32} />
                  </div>
                )}

                <div className={`max-w-[75%] text-xs md:text-sm ${message.type === "user" ? "text-right" : ""}`}>
                  <div className={`p-4 rounded-xl ${message.type === "user" ? "bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white" : "bg-[#1a1a1a] text-[#d8e1f2]"} whitespace-pre-wrap transition-all duration-200`}>
                    {message.text}
                  </div>

                  {message.type === "lucy" && (message as any).investmentSuggestion && (
                    <div className="mt-3 p-4 bg-[#141414] border border-[#4a70e033] rounded-xl">
                      <div className="text-xs font-semibold text-[#5b8fff] uppercase">Recommended Investment</div>
                      <div className="mt-2 font-semibold text-[#d8e1f2]">{(message as any).investmentSuggestion.vaultName}</div>
                      <div className="flex gap-3 mt-2">
                        <div className="text-xs bg-[#4a70e033] px-2 py-1 rounded text-[#5b8fff]">{(message as any).investmentSuggestion.apy} APY</div>
                        <div className="text-xs bg-[#00d37b22] px-2 py-1 rounded text-[#00d37b]">{(message as any).investmentSuggestion.risk} Risk</div>
                      </div>
                      <p className="text-xs text-[#9a9a9a] mt-2">{(message as any).investmentSuggestion.reason}</p>
                    </div>
                  )}

                  {message.type === "lucy" && (message as any).suggestions && (message as any).suggestions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(message as any).suggestions.map((s: Suggestion, idx: number) => (
                        <button
                          key={idx}
                          onClick={() => (s.action === "invest" ? handleInvest(s.vaultId) : handleSuggestionClick(s))}
                          className={`px-3 py-2 rounded-md text-xs md:text-sm ${s.action === "invest" ? "bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white" : "bg-[#1a1a1a] text-[#5b8fff] border border-[#4a70e033]"}`}
                        >
                          {s.text}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full flex justify-center overflow-hidden border border-[#4a70e022]">
                  <Image src={imgImageRemovebgPreview11} alt="Lucy" width={32} height={32} />
                </div>
                <div className="p-3 bg-[#1a1a1a] rounded-xl">
                  <TypingDots />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* input */}
          <div className="sticky bottom-0 bg-transparent px-3 md:px-6 pt-3 pb-3 md:pb-6">
            <div className="max-w-[1200px] mx-auto">
              <div className="flex items-center gap-3 p-2 md:p-4 bg-[#1a1a1a] border border-[rgba(255,255,255,0.06)] rounded-xl">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Ask Lucy anything about vaults..."
                  className="flex-1 bg-transparent outline-none max-sm:text-sm text-[#d8e1f2] placeholder:text-[#9a9a9a]"
                  aria-label="Chat input"
                />
                <button
                  onClick={() => handleSendMessage(inputValue)}
                  disabled={!inputValue.trim() || isTyping}
                  className="px-4 py-2 rounded-lg bg-gradient-to-br from-[#4a70e0] to-[#5b8fff] text-white disabled:opacity-50"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M18 2L9 11M18 2L12 18L9 11M18 2L2 8L9 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LucyAIChat;

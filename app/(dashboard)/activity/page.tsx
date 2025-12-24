// src/components/RecentActivityPage.tsx
"use client";
import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  imgPaperPlaneRight,
  imgDownload,
  imgSwap,
} from "@/constants/images";
import { useWalletAuth } from "@/hooks/useWalletAuth";
import { useWalletContext } from "@/context/WalletContext";
import { useTransactions } from "@/context/TransactionsContext";
import { shortenAddress } from "@/lib/helpers";

type RawTx = {
  id?: string;
  txHash?: string;
  type?: string;
  token?: string;
  tokenSymbol?: string;
  amount?: number | string;
  timestamp?: string | number;
  sender?: string | null;
  recipient?: string | null;
  vaultPubkey?: string | null;
  result?: string;
  details?: string;
  [k: string]: any;
};

const TX_LS_PREFIX = "senti:txs:";

/* ---------------------------
   small localStorage helpers
   --------------------------- */
function safeReadJSON<T = any>(key: string, fallback: T): T {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (e) {
    console.warn("safeReadJSON failed", e);
    return fallback;
  }
}
function safeWriteJSON(key: string, val: any) {
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.warn("safeWriteJSON failed", e);
  }
}

/* ---------------------------
   UI helpers (preserve look)
   --------------------------- */

function getTypeIconFilter(type?: string) {
  const t = (type || "").toLowerCase();
  if (t === "received" || t === "vault withdrawal" || t === "withdrew" || t === "reward") {
    // green-ish
    return "brightness(0) saturate(100%) invert(61%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(97%) contrast(85%)";
  }
  if (t === "sent" || t === "vault fee" || t === "vault deposit" || t === "deposited") {
    // red-ish
    return "brightness(0) saturate(100%) invert(48%) sepia(96%) saturate(1352%) hue-rotate(325deg) brightness(101%) contrast(101%)";
  }
  if (t === "swap") {
    // blue-ish
    return "brightness(0) saturate(100%) invert(45%) sepia(91%) saturate(1582%) hue-rotate(210deg) brightness(99%) contrast(90%)";
  }
  return "brightness(0) invert(1)";
}

function pickIconForType(type?: string) {
  const t = (type || "").toLowerCase();
  if (t === "swap") return imgSwap;
  if (t === "fee" || t === "deposit" || t === "deposited") return imgPaperPlaneRight; // same as send
  if (t === "withdrawal" || t === "withdraw" || t === "withdrew" ) return imgDownload; // same as receive
  if (t === "receive" || t === "reward") return imgDownload;
  if (t === "send" || t === "sent") return imgPaperPlaneRight;
  return imgDownload;
}

/* ---------------------------
   Type detection helpers (copied/kept from TransactionsList)
   --------------------------- */
const normalizedType = (tx: RawTx) => ((tx.type || "") as string).toLowerCase().trim();

/* ---------------------------
   Date helpers
   --------------------------- */
function toISODateKey(d: Date) {
  // returns YYYY-MM-DD for grouping (local date)
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dateLabelForKey(key: string) {
  // key is YYYY-MM-DD; produce Today / Yesterday / "Nov 4, 2024"
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  const todayKey = toISODateKey(today);
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const yesterdayKey = toISODateKey(yesterday);

  if (key === todayKey) return "Today";
  if (key === yesterdayKey) return "Yesterday";

  // format like "Nov 4, 2024"
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/* ---------------------------
   Component
   --------------------------- */
export default function RecentActivityPage() {
  const { pubKey } = useWalletContext();
  const { monitorAndFetchAllTransactions } = useWalletAuth();
  const { transactions, loading, error, refresh } = useTransactions();

  // filter state
  const [filter, setFilter] = useState<"all" | "vault deposits" | "vault withdrawals">("all");

  const txStorageKey = pubKey ? `${TX_LS_PREFIX}${pubKey}` : null;
  const CLUSTER = process.env.NEXT_PUBLIC_SOLANA_CLUSTER || "devnet";
  const explorerTxUrl = (txid: string) => `https://explorer.solana.com/tx/${txid}?cluster=${CLUSTER}`;

  useEffect(() => { 
    refresh();
  }, []);

  // derived rows shaped to match your UI, with direction + shortened address + token
  const rows = useMemo(() => {
    return transactions.map((tx) => {
      const t = normalizedType(tx);
      let label = "";
      if (t === "receive" || t === "received") label = "Received";
      else if (t === "reward") label = "Reward";
      else if (t === "send" || t === "sent") label = "Sent";
      else if (t === "deposit" || t === "deposited") label = "Vault Deposit";
      else if (t === "withdraw" || t === "withdrawal" || t === "withdrew") label = "Vault Withdrawal";
      else if (t === "fee" || t === "txn_fee" || t === "transfer_fee") label = "Vault Fee";
      else label = (tx.type || "Tx").toString();

      // determine token symbol (try multiple fields)
      const token = (tx.token || tx.tokenSymbol || (typeof tx.details === "string" && tx.details.match(/[A-Z]{2,6}/)?.[0]) || "TOKEN").toString();

      // determine counterparty (sender/recipient/vault)
      let counterpartyRaw = "";
      if (t === "receive" || t === "received") counterpartyRaw = tx.sender ?? "";
      else if (t === "send" || t === "sent") counterpartyRaw = tx.recipient ?? "";
      else if (t === "deposit" || t === "deposited" || t === "withdraw" || t === "withdrawal" || t === "withdrew" || t === "reward") counterpartyRaw = tx.vaultPubkey ?? (tx.recipient ?? tx.sender ?? "");
      else counterpartyRaw = tx.recipient ?? tx.sender ?? "";

      const counterparty = counterpartyRaw ? shortenAddress(String(counterpartyRaw)) : "-";

      // determine positive/negative (positive => direction = From, negative => To)
      const positive = t === "receive" || t === "reward" || t === "withdraw" || t === "withdrawal" || t === "withdrew";
      const negative = t === "send" || t === "sent" || t === "fee" || t === "deposit" || t === "deposited";

      const direction = positive ? "From" : negative ? "To" : (t === "deposit" ? "To" : "With");

      // amount string formatting (preserve existing shape if string)
      const amountStr =
        typeof tx.amount === "number"
          ? (positive ? `+${tx.amount.toFixed(2)} ${token}` : `-${Math.abs(tx.amount).toFixed(2)} ${token}`)
          : (typeof tx.amount === "string" ? tx.amount : "");

      const dateObj = tx.timestamp ? new Date(tx.timestamp) : null;

      // TIME: show hours and minutes only (no seconds)
      const time = dateObj
        ? dateObj.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
        : "";

      // DATE for desktop table: format like "nov 2 , 2024" (lowercase + space before comma to match requested format)
      const date = dateObj
        ? dateObj
            .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
        : "";

      const icon = pickIconForType(t);

      return {
        id: tx.id ?? tx.txHash ?? Math.random().toString(36).slice(2, 9),
        date,
        time,
        rawDateObj: dateObj,
        type: label,
        token,
        direction,
        counterparty,
        amount: amountStr,
        icon,
        txHash: tx.txHash ?? "",
      };
    });
  }, [transactions]);

  // filters
  const filtered = useMemo(() => {
    if (filter === "all") return rows;
    if (filter === "vault deposits") return rows.filter((r) => r.type.toLowerCase() === "vault deposit" || r.type.toLowerCase() === "deposit");
    if (filter === "vault withdrawals") return rows.filter((r) => r.type.toLowerCase() === "vault withdrawal" || r.type.toLowerCase() === "withdraw");
    return rows;
  }, [rows, filter]);

  // group filtered rows by ISO date key (YYYY-MM-DD), sorted descending (newest first)
  const groupedByDate = useMemo(() => {
    const map: Record<string, typeof filtered> = {};

    filtered.forEach((r) => {
      const dateKey = r.rawDateObj ? toISODateKey(r.rawDateObj) : "unknown";
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(r);
    });

    // sort entries by date desc, but keep "unknown" at the end
    const keys = Object.keys(map).sort((a, b) => {
      if (a === "unknown") return 1;
      if (b === "unknown") return -1;
      return a > b ? -1 : 1;
    });

    // produce ordered array of { key, label, items }
    return keys.map((k) => ({
      key: k,
      label: k === "unknown" ? "Unknown date" : dateLabelForKey(k),
      items: map[k],
    }));
  }, [filtered]);

  // mobile click handler to open explorer for a given txHash
  const handleOpenExplorer = (txHash?: string) => {
    if (!txHash) return;
    const url = explorerTxUrl(txHash);
    // open in new tab / window
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="w-full flex flex-col gap-7 p-4 md:p-8 overflow-y-auto">
      {/* Header */}
      <div className="w-full flex max-md:flex-col items-start justify-between gap-4">
        <div className="max-md:hidden">
          <h1 className="text-xl md:text-2xl font-semibold text-[#d8e1f2] mb-1">Recent Activity</h1>
          <p className="text-xs md:text-sm text-[#9a9a9a]">View all your transaction history</p>
        </div>

        <div className="flex max-md:self-end items-center gap-3">
          <div className="inline-flex rounded-md bg-[#1F1F1F] p-1">
            <button
              onClick={() => setFilter("all")}
              className={`px-3 py-1 rounded-md text-sm ${filter === "all" ? "bg-[#292929] font-semibold text-white" : "text-[#A4A4A4]"}`}
              aria-pressed={filter === "all"}
            >
              All
            </button>
            <button
              onClick={() => setFilter("vault deposits")}
              className={`px-3 py-1 rounded-md text-sm ${filter === "vault deposits" ? "bg-[#292929] font-semibold text-white" : "text-[#A4A4A4]"}`}
              aria-pressed={filter === "vault deposits"}
            >
              Deposits
            </button>
            <button
              onClick={() => setFilter("vault withdrawals")}
              className={`px-3 py-1 rounded-md text-sm ${filter === "vault withdrawals" ? "bg-[#292929] font-semibold text-white" : "text-[#A4A4A4]"}`}
              aria-pressed={filter === "vault withdrawals"}
            >
              Withdrawals
            </button>
          </div>

          {/* <button
            onClick={handleManualRefresh}
            className="px-3 py-1 rounded-md text-sm bg-[#0b74ff] text-white ml-2"
            aria-label="Refresh transactions"
          >
            Refresh
          </button> */}
        </div>
      </div>

      {/* Table container (desktop) */}
      <div className="max-sm:hidden w-full bg-[#141414] rounded-2xl border border-[rgba(255,255,255,0.08)] shadow-sm overflow-x-hidden">
        <table className="w-full table-auto">
          <thead className="bg-[#1a1a1a]">
            <tr>
              <th className="hidden md:table-cell px-4 py-4 text-left text-xs font-semibold text-[#9a9a9a] uppercase tracking-wide">Date</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-[#9a9a9a] uppercase tracking-wide">Type</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-[#9a9a9a] uppercase tracking-wide">Details</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-[#9a9a9a] uppercase tracking-wide">Tx Hash</th>
              <th className="px-4 py-4 text-left text-xs font-semibold text-[#9a9a9a] uppercase tracking-wide">Amount</th>
            </tr>
          </thead>

          <tbody>
            { error ? (
              <tr>
                <td colSpan={5} className="text-center py-6 text-red-400">{error}</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-6 text-[#A4A4A4]">No transactions</td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="border-b border-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.02)]">
                  <td className="hidden md:table-cell px-4 py-4 align-top">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-medium text-[#d8e1f2]">{r.date}</span>
                      <span className="text-xs text-[#9a9a9a]">{r.time}</span>
                    </div>
                  </td>

                  <td className="px-4 py-4 align-middle">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-5 h-5 relative flex-shrink-0"
                        style={{ filter: getTypeIconFilter(r.type) }}
                      >
                        <Image src={r.icon} alt={r.type} fill style={{ objectFit: "contain" }} />
                      </div>
                      <span className="text-sm font-medium text-[#d8e1f2]">{r.type}</span>
                    </div>
                  </td>

                  {/* Details: show token, direction (From/To) and shortened counterparty */}
                  <td className="px-4 py-4 align-middle">
                    <div>
                      <div className="text-sm font-semibold text-[#d8e1f2]">{r.token}</div>
                      <div className="text-xs text-[#9a9a9a]">
                        {r.direction} <span className="font-mono md:ml-2">{r.counterparty}</span>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4 align-middle">
                    {r.txHash ? (
                      <a
                        href={explorerTxUrl(r.txHash)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-[#9a9a9a] underline"
                      >
                        {shortenAddress(r.txHash)}
                      </a>
                    ) : (
                      <span className="text-xs text-[#9a9a9a]">-</span>
                    )}
                  </td>

                  <td className="px-4 py-4 align-middle">
                    <span className={`text-sm font-semibold ${r.amount?.toString().startsWith("-") ? "text-red-500" : "text-emerald-500"}`}>
                      {r.amount}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile view: grouped by date with clickable cards */}
      <div className="sm:hidden w-full">
        {error ? (
          <div>
            <div className="text-center py-6 text-red-400">{error}</div>
          </div>
        ) : filtered.length === 0 ? (
          <div>
            <div className="text-center py-6 text-[#A4A4A4]">No transactions</div>
          </div>
        ) : (
          groupedByDate.map((group) => (
            <div key={group.key} className="mb-4">
              <div className="px-2 mb-2">
                <h3 className="text-sm font-semibold text-[#9a9a9a]">{group.label}</h3>
              </div>

              <div className="flex flex-col gap-3">
                {group.items.map((r) => (
                  <div
                    key={r.id}
                    role={r.txHash ? "link" : "button"}
                    tabIndex={0}
                    onClick={() => r.txHash && handleOpenExplorer(r.txHash)}
                    onKeyDown={(e) => {
                      if ((e.key === "Enter" || e.key === " ") && r.txHash) {
                        handleOpenExplorer(r.txHash);
                      }
                    }}
                    className="bg-[#141414] p-4 flex justify-between items-center rounded-2xl border border-[rgba(255,255,255,0.08)] shadow-sm overflow-x-hidden cursor-pointer"
                  >
                    <div className="flex items-center justify-center gap-4">
                      <div
                        className="w-7 h-7 relative flex-shrink-0"
                        style={{ filter: getTypeIconFilter(r.type) }}
                      >
                        <Image src={r.icon} alt={r.type} fill style={{ objectFit: "contain" }} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#d8e1f2]">{r.type}</p>
                        <p className="text-xs text-[#9a9a9a]">{r.direction} {r.counterparty}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`font-semibold ${r.amount?.toString().startsWith("-") ? "text-red-500" : "text-emerald-500"}`}>
                        {r.amount}
                      </span>
                      <div className="text-xs text-[#7e7e7e] mt-1">{r.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

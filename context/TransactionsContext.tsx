// src/contexts/TransactionsContext.tsx
"use client";

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { useWalletContext } from "@/context/WalletContext";
import { useWalletAuth } from "@/hooks/useWalletAuth";

export type RawTx = {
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
   Context shape
   --------------------------- */
type TransactionsContextValue = {
  transactions: RawTx[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  // convenience: force re-read snapshot from localStorage
  reloadSnapshot: () => void;
};

const TransactionsContext = createContext<TransactionsContextValue | null>(null);

/* ---------------------------
   Provider
   --------------------------- */
export const TransactionsProvider: React.FC<React.PropsWithChildren<{}>> = ({ children }) => {
  const { pubKey } = useWalletContext();
  const { monitorAndFetchAllTransactions } = useWalletAuth();

  const [transactions, setTransactions] = useState<RawTx[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // avoid duplicate concurrent fetches
  const inflightRef = useRef<Promise<void> | null>(null);

  // localStorage key per wallet
  const txStorageKey = pubKey ? `${TX_LS_PREFIX}${pubKey}` : null;

  const loadSnapshot = useCallback(() => {
    if (!txStorageKey) {
      setTransactions([]);
      return;
    }
    const cached = safeReadJSON<RawTx[]>(txStorageKey, []);
    if (cached && cached.length > 0) setTransactions(cached);
  }, [txStorageKey]);

  // primary refresh function (exposed)
  const refresh = useCallback(async () => {
    if (!pubKey || !monitorAndFetchAllTransactions) {
      // still read snapshot if no wallet
      loadSnapshot();
      return;
    }

    // reuse inflight
    if (inflightRef.current) return inflightRef.current;

    setLoading(true);
    setError(null);

    const p = (async () => {
      try {
        const res = await monitorAndFetchAllTransactions(["SOL", "USDC", "USDT"]);
        const fetched = res?.transactions ?? [];
        setTransactions(fetched);
        if (txStorageKey) safeWriteJSON(txStorageKey, fetched);
        setError(null);
      } catch (err: any) {
        console.error("Transactions refresh failed", err);
        setError(err?.message ?? String(err));
        // leave transactions as-is (use snapshot if exists)
      } finally {
        setLoading(false);
        inflightRef.current = null;
      }
    })();

    inflightRef.current = p;
    return p;
  }, [pubKey, monitorAndFetchAllTransactions, txStorageKey, loadSnapshot]);

  const reloadSnapshot = useCallback(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  // initial load: read snapshot then try refresh in background
  useEffect(() => {
    let mounted = true;
    setError(null);

    if (!txStorageKey) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    const cached = safeReadJSON<RawTx[]>(txStorageKey, []);
    if (cached && cached.length > 0) {
      setTransactions(cached);
      setLoading(false);
    } else {
      setTransactions([]);
      setLoading(true);
    }

    (async () => {
      if (!mounted) return;
      // If wallet and monitor available, attempt refresh but don't fail hard on error
      if (pubKey) {
        try {
          await refresh();
        } catch {
          /* handled inside refresh */
        }
      } else {
        // ensure loading is false if no wallet
        setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [pubKey, txStorageKey, monitorAndFetchAllTransactions, refresh]);

  // Expose API
  const value: TransactionsContextValue = {
    transactions,
    loading,
    error,
    refresh,
    reloadSnapshot,
  };

  return <TransactionsContext.Provider value={value}>{children}</TransactionsContext.Provider>;
};

/* ---------------------------
   Hook for consuming components
   --------------------------- */
export function useTransactions() {
  const ctx = useContext(TransactionsContext);
  if (!ctx) {
    throw new Error("useTransactions must be used within TransactionsProvider");
  }
  return ctx;
}

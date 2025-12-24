// src/hooks/useWalletBalancesRealtime.ts
// Fully commented version: each section and important line explained.

"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { Connection, PublicKey, AccountInfo, KeyedAccountInfo } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { TokenListProvider, TokenInfo } from "@solana/spl-token-registry";
import { useWalletContext } from "@/context/WalletContext";
import { usePythPrices, PythPrice } from "@/hooks/usePythPrices";

/*
  Type declarations used by the hook. These make the hook easier to reason about
  and ensure callers get predictable shapes.
*/

export type TokenAsset = {
  // The mint address (unique identifier) for this token
  mint: string;
  // Raw integer amount (as string) returned by Solana token account
  amountRaw: string;
  // Human-readable amount (e.g., 1.23) computed using decimals
  uiAmount?: number | null;
  // Native decimals for this token (e.g., 6 for USDC)
  decimals: number;
  // Optional metadata fields (populated from token list map)
  tokenName?: string;
  tokenSymbol?: string;
  tokenIcon?: string;
  // The token account address (each token balance is held in an SPL token account)
  accountAddress: string;
};

export type SymbolBalance = {
  // Short ticker/symbol like 'USDC' or 'SOL'
  symbol: string;
  // Combined UI amount across all mints/accounts with the same symbol
  uiAmount: number;
  // USD price (from Pyth) if available
  usdPrice?: number | null;
  // Calculated USD value = uiAmount * usdPrice
  usdValue?: number;
  // Raw list of mint addresses included when aggregating
  rawMints?: string[];
};

export type WalletBalancesRealtimeResult = {
  // Native SOL balance in SOL (not lamports)
  solBalance: number | null;
  // List of TokenAsset representing token accounts with balances
  tokens: TokenAsset[];
  // Loading flag
  loading: boolean;
  // Error string if something went wrong
  error: string | null;
  // Manual refresh function
  refresh: () => Promise<void>;
  // Map of prices from the Pyth hook (keyed by symbol)
  prices: Record<string, PythPrice | undefined>;
  // Aggregated balances keyed by symbol
  bySymbol: Record<string, SymbolBalance>;
  // Combined USD value of wallet computed from available prices
  totalUsd: number;
};

/* ---------------- Custom token list -----------------
   Add tokens that aren't in the default tokenlist provider
   (useful for local devnets or custom mints). These are
   merged into the token map later.
*/
const CUSTOM_TOKENS: TokenInfo[] = [
  {
    chainId: 103, // Devnet chain id in token-registry conventions
    address: "22KGUJ2Po5brw8X3J766uNhGCs2KsXCrGan7GLpAaXkA",
    name: "USDC-SENTI",
    symbol: "USDC",
    decimals: 6,
    logoURI: "https://raw.githubusercontent.com/ekegrant59/solana-token-metadata/da2af1ffa9e47ee456c676a66c8194b6ed11fcf2/usdc.png",
  },
  {
    chainId: 103,
    address: "9QfKmkDWgywmGyZdkFLk54YE6TnjPUPPaxrvGnYwEU4f",
    name: "USDT-SENTI",
    symbol: "USDT",
    decimals: 6,
    logoURI: "https://raw.githubusercontent.com/ekegrant59/solana-token-metadata/da2af1ffa9e47ee456c676a66c8194b6ed11fcf2/usdt.png",
  },
];

/* ---------------- Configurable constants ---------------- */
const DEFAULT_RPC = "https://api.devnet.solana.com"; // fallback RPC
const MIN_INIT_INTERVAL_MS = 5000; // minimum time between re-inits
const POLL_INTERVAL_NORMAL = 15_000; // normal polling interval (ms)
const POLL_INTERVAL_BACKGROUND = 60_000; // polling interval when document hidden
const POLL_INTERVAL_RATE_LIMIT_BASE = 10_000; // base backoff when rate-limited
const MAX_POLL_BACKOFF_MS = 120_000; // maximum backoff when exponentializing
const MAX_PER_ACCOUNT_SUBSCRIPTIONS = 10; // fallback limit for per-account subs
const LS_SOL_KEY = "senti:balances:sol"; // localStorage key for SOL snapshot
const LS_TOKENS_KEY = "senti:balances:tokens"; // localStorage key for tokens
const LS_PYTH_PRICES_KEY = "senti:prices:pyth"; // localStorage key for pyth prices

/* ---------------- Module token list cache -----------------
   We keep a simple module-level cache so repeated hook instances don't
   re-download the token list. Two variables allow us to handle in-flight
   loads and a cached result.
*/
let GLOBAL_TOKEN_MAP: Map<string, TokenInfo> | null = null;
let GLOBAL_TOKEN_MAP_PROMISE: Promise<Map<string, TokenInfo>> | null = null;

async function loadTokenListForChain(chainId: number): Promise<Map<string, TokenInfo>> {
  // If we already have the map, return immediately
  if (GLOBAL_TOKEN_MAP) return GLOBAL_TOKEN_MAP;
  // If a load is already in progress, return the same promise so callers wait
  if (GLOBAL_TOKEN_MAP_PROMISE) return GLOBAL_TOKEN_MAP_PROMISE;

  // Start a new async load and store the promise
  GLOBAL_TOKEN_MAP_PROMISE = (async () => {
    try {
      const provider = new TokenListProvider();
      // resolve loads the registry package and returns a container
      const container = await provider.resolve();
      // filter by chain id and get list
      const list = container.filterByChainId(chainId).getList();
      // build a map keyed by mint address
      const map = new Map(list.map((t: TokenInfo) => [t.address, t]));

      // add any custom tokens configured above (overrides or supplements)
      CUSTOM_TOKENS.forEach((t) => {
        map.set(t.address, t);
      });

      GLOBAL_TOKEN_MAP = map;
      return map;
    } catch (err) {
      // If token list resolution fails, warn and still expose custom tokens
      console.warn("TokenListProvider.resolve failed", err);
      const map = new Map<string, TokenInfo>();
      CUSTOM_TOKENS.forEach((t) => {
        map.set(t.address, t);
      });
      GLOBAL_TOKEN_MAP = map;
      return GLOBAL_TOKEN_MAP;
    } finally {
      // Clear the in-flight promise so future calls can start a new one if needed
      GLOBAL_TOKEN_MAP_PROMISE = null;
    }
  })();

  return GLOBAL_TOKEN_MAP_PROMISE;
}

/* ---------------- small utilities ---------------- */

function safeReadJSON<T = any>(key: string, fallback: T): T {
  // Read from localStorage but fail gracefully in SSR or on parse errors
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
  // Write to localStorage but skip in SSR and swallow errors
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.warn("safeWriteJSON failed", e);
  }
}

function debounce<T extends (...args: any[]) => void>(fn: T, wait = 300) {
  // Simple debounce utility using setTimeout; intended for localStorage writes
  let t: number | null = null;
  return (...args: Parameters<T>) => {
    if (t) window.clearTimeout(t);
    t = window.setTimeout(() => {
      t = null;
      try {
        fn(...args);
      } catch (e) {
        console.warn("debounced fn error", e);
      }
    }, wait);
  };
}

function getChainIdForRpc(url: string) {
  // Infer chain id from rpc url substring; simple heuristic for devnet/testnet/mainnet
  if (url.includes("devnet")) return 103;
  if (url.includes("testnet")) return 102;
  return 101; // mainnet
}

function extractParsedTokenAccount(infoObj: any) {
  // Accept different shapes of parsed account info returned by different subscription
  // handlers and normalize to a single object with mint, owner and tokenAmount
  const parsed =
    infoObj?.account?.data?.parsed?.info ??
    infoObj?.parsed?.info ??
    (infoObj?.data?.parsed?.info ? infoObj.data.parsed.info : undefined) ??
    infoObj?.parsed;
  if (!parsed) return null;
  const tokenAmount = parsed.tokenAmount;
  if (!tokenAmount) return null;
  return {
    mint: parsed.mint as string,
    owner: parsed.owner as string,
    amountRaw: tokenAmount.amount as string,
    uiAmount: tokenAmount.uiAmount as number,
    decimals: tokenAmount.decimals as number,
  };
}

/* ---------------- Hook ---------------- */
export function useWalletBalancesRealtime(rpcUrl?: string): WalletBalancesRealtimeResult {
  // Get the public key from wallet context (assumes the app provides this context)
  const { pubKey } = useWalletContext();

  // Persisted snapshots: read initial values from localStorage so the UI can show
  // a quick snapshot while the real-time subscriptions / RPC calls initialize.
  const [solBalance, setSolBalance] = useState<number | null>(() =>
    typeof window === "undefined" ? null : safeReadJSON<number | null>(LS_SOL_KEY, null)
  );
  const [tokens, setTokens] = useState<TokenAsset[]>(() =>
    typeof window === "undefined" ? [] : safeReadJSON<TokenAsset[]>(LS_TOKENS_KEY, [])
  );
  const [pythCached, setPythCached] = useState<Record<string, PythPrice> | null>(() =>
    typeof window === "undefined" ? null : safeReadJSON<Record<string, PythPrice> | null>(LS_PYTH_PRICES_KEY, null)
  );

  // loading & error state
  const [loading, setLoading] = useState<boolean>(() => {
    const hasSol = typeof solBalance === "number";
    const hasTokens = Array.isArray(tokens) && tokens.length > 0;
    // if we already have a snapshot then don't consider it loading
    return !(hasSol || hasTokens);
  });
  const [error, setError] = useState<string | null>(null);

  // refs and memoized values used across callbacks
  const tokenMapRef = useRef<Map<string, TokenInfo> | undefined>(undefined);
  const resolvedRpc = rpcUrl ?? DEFAULT_RPC; // allow overriding the rpc url
  // memoize a Connection object so re-renders don't reconstruct it repeatedly
  const connection = useMemo(() => new Connection(resolvedRpc, "confirmed"), [resolvedRpc]);
  const lastInitRef = useRef<number | null>(null);

  // Pyth prices are loaded through a separate shared hook so multiple components
  // can share the same source of truth for price data.
  const { prices: pythPricesRaw, isLoading: pricesLoading } = usePythPrices();

  // Keep a string snapshot of the lightweight pyth prices in a ref for change detection
  const pythCachedRef = useRef<string | null>(typeof window !== "undefined" ? localStorage.getItem(LS_PYTH_PRICES_KEY) ?? null : null);

  // Persist lightweight version of pyth prices when pythPricesRaw updates
  useEffect(() => {
    if (!pythPricesRaw || Object.keys(pythPricesRaw).length === 0) return;
    try {
      const lightweight: Record<string, PythPrice> = {};
      Object.entries(pythPricesRaw).forEach(([k, v]) => {
        if (!v) return;
        // keep only the essential fields to reduce localStorage footprint
        lightweight[k] = {
          price: v.price ?? null,
          conf: v.conf ?? null,
          expo: v.expo ?? null,
          publish_time: v.publish_time ?? null,
        };
      });
      const serialized = JSON.stringify(lightweight);
      if (serialized !== pythCachedRef.current) {
        pythCachedRef.current = serialized;
        setPythCached(lightweight);
        safeWriteJSON(LS_PYTH_PRICES_KEY, lightweight);
      }
    } catch (e) {
      console.warn("persisting pyth prices failed", e);
    }
  }, [pythPricesRaw]);

  // Choose which prices to use: live pyth hook results first, otherwise the cached snapshot
  const pythPrices = useMemo(() => {
    if (pythPricesRaw && Object.keys(pythPricesRaw).length > 0) return pythPricesRaw;
    if (pythCached) return pythCached;
    return {};
  }, [pythPricesRaw, pythCached]);

  // Debounced persistence functions to avoid hammering localStorage
  const persistSolDebounced = useRef(debounce((v: number | null) => safeWriteJSON(LS_SOL_KEY, v), 400)).current;
  const persistTokensDebounced = useRef(debounce((v: TokenAsset[]) => safeWriteJSON(LS_TOKENS_KEY, v), 700)).current;

  // inflightFetchRef prevents overlapping fetchBalances calls; rateLimitRef tracks backoff
  const inflightFetchRef = useRef<Promise<void> | null>(null);
  const rateLimitRef = useRef<{ inRateLimit: boolean; backoffMs: number; last429: number | null }>({
    inRateLimit: false,
    backoffMs: POLL_INTERVAL_RATE_LIMIT_BASE,
    last429: null,
  });
  const pollTimerRef = useRef<number | null>(null);

  /*
    schedulePolling and stopPolling manage the poll timer. The schedule
    function chooses the interval based on whether we're currently rate-limited.
  */
  const schedulePolling = useCallback((baseMs = POLL_INTERVAL_NORMAL) => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    const { inRateLimit, backoffMs } = rateLimitRef.current;
    const interval = inRateLimit ? Math.min(backoffMs, MAX_POLL_BACKOFF_MS) : baseMs;

    pollTimerRef.current = window.setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) {
        // do not fetch while document is hidden (we use different background schedule)
        return;
      }
      fetchBalances(tokenMapRef.current).catch(() => {});
    }, interval);
  }, []);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  /*
    markRateLimited: called when server responds with a 429-like error.
    It flips the inRateLimit flag, increases backoff, schedules polling with
    the backoff interval and sets a timeout to attempt a recovery fetch.
  */
  const markRateLimited = useCallback(() => {
    rateLimitRef.current.inRateLimit = true;
    rateLimitRef.current.last429 = Date.now();
    rateLimitRef.current.backoffMs = Math.min(rateLimitRef.current.backoffMs * 2 || POLL_INTERVAL_RATE_LIMIT_BASE, MAX_POLL_BACKOFF_MS);
    schedulePolling(rateLimitRef.current.backoffMs);
    window.setTimeout(() => {
      fetchBalances(tokenMapRef.current)
        .then(() => {
          // success -> clear rate limit state and restore normal polling
          rateLimitRef.current.inRateLimit = false;
          rateLimitRef.current.backoffMs = POLL_INTERVAL_RATE_LIMIT_BASE;
          stopPolling();
          schedulePolling(POLL_INTERVAL_NORMAL);
        })
        .catch(() => {});
    }, rateLimitRef.current.backoffMs);
  }, [schedulePolling, stopPolling]);

  /*
    fetchBalances: main function that queries the RPC for SOL balance and token accounts.
    It avoids overlapping calls using inflightFetchRef and updates state + localStorage.
  */
  const fetchBalances = useCallback(
    async (tokenMap?: Map<string, TokenInfo>) => {
      // If no wallet is connected, nothing to fetch.
      if (!pubKey) return;
      // Avoid concurrent invocations
      if (inflightFetchRef.current) return inflightFetchRef.current;

      setError(null);

      const p = (async () => {
        try {
          const owner = new PublicKey(pubKey);

          // get SOL balance in lamports and convert to SOL
          const lamports = await connection.getBalance(owner, "confirmed");
          const newSol = lamports / 1e9;
          setSolBalance((prev) => {
            if (prev !== newSol) persistSolDebounced(newSol);
            return newSol;
          });

          // fetch parsed token accounts for owner (this returns all SPL token accounts)
          const resp = await connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID });

          const parsedTokens: TokenAsset[] = resp.value
            .map((t) => {
              try {
                const parsedInfo = (t.account.data as any).parsed?.info;
                if (!parsedInfo) return null;
                const tokenAmount = parsedInfo.tokenAmount;
                const mint = parsedInfo.mint;

                // try to enrich with token metadata from tokenMap (includes CUSTOM_TOKENS)
                const tokenInfo = tokenMap?.get(mint);

                return {
                  mint,
                  amountRaw: tokenAmount.amount,
                  uiAmount: tokenAmount.uiAmount,
                  decimals: tokenAmount.decimals,
                  accountAddress: t.pubkey.toBase58(),
                  tokenName: tokenInfo?.name,
                  tokenSymbol: tokenInfo?.symbol,
                  tokenIcon: tokenInfo?.logoURI,
                } as TokenAsset;
              } catch (err) {
                console.warn("parse token account failed", err);
                return null;
              }
            })
            .filter(Boolean) as TokenAsset[];

          // filter out zero balances
          const nonZero = parsedTokens.filter((t) => t.amountRaw !== "0");

          // update state and persist only when something meaningful changed
          setTokens((prev) => {
            const needPersist =
              prev.length !== nonZero.length ||
              JSON.stringify(prev.map((p) => p.accountAddress + ":" + p.amountRaw)) !== JSON.stringify(nonZero.map((n) => n.accountAddress + ":" + n.amountRaw));
            if (needPersist) persistTokensDebounced(nonZero);
            return nonZero;
          });

          // If we were previously rate-limited and succeeded, clear that state and restore normal polling
          if (rateLimitRef.current.inRateLimit) {
            rateLimitRef.current.inRateLimit = false;
            rateLimitRef.current.backoffMs = POLL_INTERVAL_RATE_LIMIT_BASE;
            schedulePolling(POLL_INTERVAL_NORMAL);
          }
        } catch (err: any) {
          // handle errors and detect rate-limiting (429) heuristically
          const message = String(err?.message ?? err);
          const body = JSON.stringify(err ?? "");
          const is429 =
            /429|Too Many Requests|rate limit/i.test(message) || /429|Too Many Requests|rate limit/i.test(body);
          if (is429) {
            console.warn("Server responded with 429. Switching to rate-limited polling/backoff.");
            markRateLimited();
          } else {
            console.error("fetchBalances error", err);
            setError(err?.message ?? String(err));
          }
        } finally {
          inflightFetchRef.current = null;
        }
      })();

      inflightFetchRef.current = p;
      return p;
    },
    [pubKey, connection, persistSolDebounced, persistTokensDebounced, markRateLimited, schedulePolling]
  );

  /*
    Subscriptions / init effect: sets up Sol account subscription, token program subscription,
    or falls back to per-account subscriptions or polling when necessary.
  */
  useEffect(() => {
    // If wallet disconnected, clear state, persist cleared values and stop polling
    if (!pubKey) {
      setSolBalance(null);
      setTokens([]);
      safeWriteJSON(LS_SOL_KEY, null);
      safeWriteJSON(LS_TOKENS_KEY, []);
      stopPolling();
      return;
    }

    const now = Date.now();
    // Avoid re-initializing too frequently
    if (lastInitRef.current && now - lastInitRef.current < MIN_INIT_INTERVAL_MS) return;
    lastInitRef.current = now;

    let active = true; // used to avoid state updates after unmount
    let solSubId: number | null = null;
    let programSubId: number | null = null;
    const perAccountSubs: number[] = [];

    function handleVisibility() {
      // When the document becomes hidden, reduce polling frequency
      if (document.hidden) {
        stopPolling();
        schedulePolling(POLL_INTERVAL_BACKGROUND);
      } else {
        stopPolling();
        schedulePolling(rateLimitRef.current.inRateLimit ? rateLimitRef.current.backoffMs : POLL_INTERVAL_NORMAL);
      }
    }
    document.addEventListener?.("visibilitychange", handleVisibility);

    (async () => {
      setLoading(!(typeof solBalance === "number" || (Array.isArray(tokens) && tokens.length > 0)));
      setError(null);

      try {
        const chainId = getChainIdForRpc(resolvedRpc);
        const tokenMap = await loadTokenListForChain(chainId);
        tokenMapRef.current = tokenMap;

        // do an initial fetch using the loaded tokenMap
        fetchBalances(tokenMap).catch((e) => console.warn("background fetchBalances failed", e));

        if (!active) return;

        /* SOL account subscription */
        try {
          const owner = new PublicKey(pubKey);
          solSubId = connection.onAccountChange(
            owner,
            (accInfo: AccountInfo<Buffer>) => {
              try {
                const lamports = (accInfo as any)?.lamports ?? null;
                if (typeof lamports === "number") {
                  const sol = lamports / 1e9;
                  setSolBalance((prev) => {
                    if (prev !== sol) persistSolDebounced(sol);
                    return sol;
                  });
                } else {
                  // fallback to a full fetch when change payload isn't as expected
                  if (!inflightFetchRef.current) setTimeout(() => fetchBalances(tokenMap).catch(console.error), 800);
                }
              } catch {
                if (!inflightFetchRef.current) setTimeout(() => fetchBalances(tokenMap).catch(console.error), 1200);
              }
            },
            "confirmed"
          );
        } catch (err) {
          // If subscription fails (e.g., RPC doesn't support it) fall back to polling
          console.warn("SOL subscription failed; will rely on polling", err);
          schedulePolling(POLL_INTERVAL_NORMAL);
        }

        /* Token accounts subscription */
        try {
          const owner = new PublicKey(pubKey);
          // memcmp filter: offset 32 contains the owner pubkey in token accounts
          const filters = [{ memcmp: { offset: 32, bytes: owner.toBase58() } }];
          try {
            // onProgramAccountChange watches the token program and filters for accounts owned by the wallet
            programSubId = await connection.onProgramAccountChange(
              TOKEN_PROGRAM_ID,
              (kv: KeyedAccountInfo) => {
                try {
                  const parsed = extractParsedTokenAccount(kv);
                  if (parsed && parsed.owner === owner.toBase58()) {
                    const pubkeyStr = kv.accountId.toBase58();
                    setTokens((prev) => {
                      let found = false;
                      const out = prev.map((tok) => {
                        if (tok.accountAddress === pubkeyStr) {
                          found = true;
                          return { ...tok, amountRaw: parsed.amountRaw, uiAmount: parsed.uiAmount };
                        }
                        return tok;
                      });
                      if (!found) {
                        out.push({
                          mint: parsed.mint,
                          amountRaw: parsed.amountRaw,
                          uiAmount: parsed.uiAmount,
                          decimals: parsed.decimals,
                          accountAddress: pubkeyStr,
                          tokenName: tokenMapRef.current?.get(parsed.mint)?.name,
                          tokenSymbol: tokenMapRef.current?.get(parsed.mint)?.symbol,
                          tokenIcon: tokenMapRef.current?.get(parsed.mint)?.logoURI,
                        });
                      }
                      persistTokensDebounced(out);
                      return out;
                    });
                  } else {
                    // If the parsed data didn't match, schedule a full fetch as a fallback
                    if (!inflightFetchRef.current) setTimeout(() => fetchBalances(tokenMap).catch(console.error), 1200);
                  }
                } catch {
                  if (!inflightFetchRef.current) setTimeout(() => fetchBalances(tokenMap).catch(console.error), 1500);
                }
              },
              { filters, encoding: "jsonParsed" } as any
            );
          } catch (errA) {
            // Some RPC endpoints may not support the above variant; try a slightly different signature
            try {
              programSubId = await connection.onProgramAccountChange(
                TOKEN_PROGRAM_ID,
                (kv: KeyedAccountInfo) => {
                  const parsed = extractParsedTokenAccount(kv);
                  if (parsed) {
                    const pubkeyStr = kv.accountId.toBase58();
                    setTokens((prev) => {
                      let found = false;
                      const out = prev.map((tok) => {
                        if (tok.accountAddress === pubkeyStr) {
                          found = true;
                          return { ...tok, amountRaw: parsed.amountRaw, uiAmount: parsed.uiAmount };
                        }
                        return tok;
                      });
                      if (!found) {
                        out.push({
                          mint: parsed.mint,
                          amountRaw: parsed.amountRaw,
                          uiAmount: parsed.uiAmount,
                          decimals: parsed.decimals,
                          accountAddress: pubkeyStr,
                          tokenName: tokenMapRef.current?.get(parsed.mint)?.name,
                          tokenSymbol: tokenMapRef.current?.get(parsed.mint)?.symbol,
                          tokenIcon: tokenMapRef.current?.get(parsed.mint)?.logoURI,
                        });
                      }
                      persistTokensDebounced(out);
                      return out;
                    });
                  } else {
                    if (!inflightFetchRef.current) setTimeout(() => fetchBalances(tokenMap).catch(console.error), 1200);
                  }
                },
                "confirmed"
              );
            } catch (errB) {
              // If program-level subscription fails entirely, attempt per-account subscriptions
              console.warn("Program subscription failed; attempting per-account or polling fallback", errB);
              const tokenAccounts = tokens.length > 0 ? tokens : [];
              if (tokenAccounts.length <= MAX_PER_ACCOUNT_SUBSCRIPTIONS) {
                tokenAccounts.forEach((t) => {
                  try {
                    const pubkey = t.accountAddress;
                    const subId = connection.onAccountChange(new PublicKey(pubkey), (accInfo: AccountInfo<Buffer>) => {
                      try {
                        const parsed = (accInfo.data as any)?.parsed?.info;
                        if (!parsed) {
                          if (!inflightFetchRef.current) setTimeout(() => fetchBalances(tokenMap).catch(console.error), 1500);
                          return;
                        }
                        const tokenAmount = parsed.tokenAmount;
                        setTokens((prev) => {
                          const out = prev.map((tok) =>
                            tok.accountAddress === pubkey
                              ? { ...tok, amountRaw: tokenAmount.amount, uiAmount: tokenAmount.uiAmount }
                              : tok
                          );
                          persistTokensDebounced(out);
                          return out;
                        });
                      } catch {
                        if (!inflightFetchRef.current) setTimeout(() => fetchBalances(tokenMap).catch(console.error), 1500);
                      }
                    });
                    perAccountSubs.push(subId);
                  } catch (err) {
                    console.warn("per-account subscription failed for", t.accountAddress, err);
                  }
                });
              } else {
                // Too many tokens to subscribe to individually: fall back to polling
                schedulePolling(POLL_INTERVAL_NORMAL);
              }
            }
          }
        } catch (err) {
          console.warn("token subscription setup fallback triggered", err);
          schedulePolling(POLL_INTERVAL_NORMAL);
        }

        // If all subscription attempts failed, make sure polling is running
        if (!programSubId && perAccountSubs.length === 0 && !pollTimerRef.current) {
          schedulePolling(POLL_INTERVAL_NORMAL);
        }

        handleVisibility(); // start with correct polling based on visibility
      } catch (err) {
        console.error("init error", err);
        setError((err as any)?.message ?? "init failed");
        schedulePolling(POLL_INTERVAL_NORMAL);
      } finally {
        if (active) setLoading(false);
      }
    })();

    // cleanup on unmount or when dependencies change
    return () => {
      active = false;
      try {
        if (solSubId !== null) connection.removeAccountChangeListener(solSubId);
      } catch (e) {
        console.warn("remove sol subscription failed", e);
      }
      try {
        if (programSubId !== null) connection.removeProgramAccountChangeListener(programSubId);
      } catch (e) {
        try {
          // Some connections use a different removal method
          if (programSubId !== null) connection.removeAccountChangeListener(programSubId as number);
        } catch {}
      }
      perAccountSubs.forEach((id) => {
        try {
          connection.removeAccountChangeListener(id);
        } catch {}
      });
      stopPolling();
      document.removeEventListener?.("visibilitychange", handleVisibility);
    };
  }, [pubKey, connection, fetchBalances, resolvedRpc, schedulePolling, stopPolling, tokens, solBalance, persistSolDebounced, persistTokensDebounced]);

  // Expose a refresh function to manually trigger a fetch
  const refresh = useCallback(() => fetchBalances(tokenMapRef.current), [fetchBalances]);

  /*
    bySymbol: aggregate tokens and SOL by symbol (so UI can show a single line for "USDC"
    even if there are multiple accounts/mints with the same symbol). Also attach
    USD pricing if available from pythPrices.
  */
  const bySymbol = useMemo(() => {
    const map: Record<string, SymbolBalance> = {};
    const add = (symbol: string, uiAmount: number, mint?: string) => {
      if (!map[symbol]) {
        map[symbol] = { symbol, uiAmount: 0, usdPrice: null, usdValue: 0, rawMints: [] };
      }
      map[symbol].uiAmount += uiAmount;
      if (mint) map[symbol].rawMints!.push(mint);
    };

    if (typeof solBalance === "number") add("SOL", solBalance, "SOL_NATIVE");
    tokens.forEach((t) => {
      const symbol = t.tokenSymbol ?? t.mint;
      const ui = typeof t.uiAmount === "number" ? t.uiAmount : 0;
      add(symbol, ui, t.mint);
    });

    Object.values(map).forEach((sb) => {
      const pythEntry = (pythPrices as any)[sb.symbol] as PythPrice | undefined;
      const priceNumber = pythEntry?.price ?? null;
      sb.usdPrice = typeof priceNumber === "number" ? priceNumber : null;
      sb.usdValue = (sb.uiAmount || 0) * (sb.usdPrice || 0);
    });

    return map;
  }, [solBalance, tokens, pythPrices]);

  // Sum up USD value across all symbols
  const totalUsd = useMemo(() => Object.values(bySymbol).reduce((s, b) => s + (b.usdValue ?? 0), 0), [bySymbol]);

  const pricesOut = useMemo(() => pythPrices, [pythPrices]);

  // effective loading considers whether we have a persisted snapshot and whether price loading is ongoing
  const effectiveLoading = useMemo(() => {
    const hasSnapshot = typeof solBalance === "number" || (Array.isArray(tokens) && tokens.length > 0);
    return !hasSnapshot && (loading || pricesLoading);
  }, [loading, pricesLoading, solBalance, tokens]);

  // Return the public API of the hook
  return {
    solBalance,
    tokens,
    loading: effectiveLoading,
    error,
    refresh,
    prices: pricesOut,
    bySymbol,
    totalUsd,
  };
}

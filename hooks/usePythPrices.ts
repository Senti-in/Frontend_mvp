// src/hooks/usePythPrices.ts
import { useEffect, useRef, useState } from "react";
import { HermesClient } from "@pythnetwork/hermes-client";

/**
 * Price shape returned by the hook for each feed
 */
export type PythPrice = {
  price?: number | null;
  conf?: number | null;
  expo?: number | null;
  publish_time?: string | null; // ISO string when available
  slot?: number | null;
  raw?: any; // original parsed update for debugging
};

/**
 * Map of priceId keys to PythPrice
 */
export type PriceMap = Record<string, PythPrice>;

/**
 * Default feed ids (as provided by you)
 */
export const PRICE_IDS = {
  SOL_USD:
    "ef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d",
  USDC_USD:
    "eaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
  USDT_USD:
    "2b89b9dc8fdf9f34709a5b106b472f0f39bb6ca9ce04b0fd7f2e971688e2e53b",
} as const;

const ID_TO_SYMBOL: Record<string, string> = {
  [PRICE_IDS.SOL_USD]: "SOL",
  [PRICE_IDS.USDC_USD]: "USDC",
  [PRICE_IDS.USDT_USD]: "USDT",
};

/* ---------------------------
   Shared stream manager (module-level)
   - prevents opening multiple SSE/clients for same endpoint+ids
   - not exported, internal to module
   --------------------------- */

type Listener = (updates: Record<string, any>) => void;

type StreamEntry = {
  hermes: HermesClient;
  sse: EventSource | null;
  listeners: Set<Listener>;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  backoffMs: number;
  priceIds: string[]; // sorted canonical
  endpoint: string;
  latestPayload: Record<string, any>;
  start: () => void;
  stop: () => void;
  fetchLatest: () => Promise<void>;
};

const STREAMS: Map<string, StreamEntry> = new Map();
const DEFAULT_BACKOFF = 1000;
const MAX_BACKOFF = 30_000;

/* helper to create canonical key */
function streamKey(endpoint: string, priceIds: string[]) {
  const sorted = [...priceIds].sort();
  return `${endpoint}|${sorted.join(",")}`;
}

/* convert integer price + expo into number + metadata */
function convertPriceObject(obj: any) {
  if (!obj) return { price: null, conf: null, expo: null, publish_time: null };
  const expo = typeof obj.expo === "number" ? obj.expo : Number(obj.expo ?? 0);
  const priceInt = obj.price != null ? Number(obj.price) : null;
  const confInt = obj.conf != null ? Number(obj.conf) : null;
  const priceValue = priceInt != null ? priceInt * Math.pow(10, expo) : null;
  const publishTime =
    obj.publish_time != null ? new Date(Number(obj.publish_time) * 1000).toISOString() : null;
  return {
    price: priceValue,
    conf: confInt != null ? confInt * Math.pow(10, expo) : null,
    expo,
    publish_time: publishTime,
  };
}

/* parse incoming entry into PythPrice */
function parseUpdate(item: any) {
  const raw = item;
  const directPriceObj = item?.price ?? item?.parsed?.price ?? item?.parsed ?? item;
  const conv = convertPriceObject(directPriceObj);
  const slot = item?.metadata?.slot ?? item?.parsed?.metadata?.slot ?? null;
  const result: PythPrice = {
    price: conv.price,
    conf: conv.conf,
    expo: conv.expo,
    publish_time: conv.publish_time,
    slot: slot != null ? Number(slot) : null,
    raw,
  };
  return result;
}

/* create or return existing stream entry */
function getOrCreateStream(endpoint: string, priceIds: string[]): StreamEntry {
  const key = streamKey(endpoint, priceIds);
  const existing = STREAMS.get(key);
  if (existing) return existing;

  const hermes = new HermesClient(endpoint, {});
  let sse: EventSource | null = null;
  const listeners = new Set<Listener>();
  let isConnected = false;
  let isLoading = true;
  let error: string | null = null;
  let backoffMs = DEFAULT_BACKOFF;
  const latestPayload: Record<string, any> = {};

  async function fetchLatest() {
    isLoading = true;
    try {
      const resp = await hermes.getLatestPriceUpdates(priceIds);
      const parsedList = resp.parsed ?? resp.results ?? resp;
      const map: Record<string, any> = {};
      if (Array.isArray(parsedList)) {
        parsedList.forEach((item: any, i: number) => {
          const id = item?.id ?? priceIds[i] ?? `feed_${i}`;
          map[id] = parseUpdate(item);
        });
      } else if (typeof parsedList === "object") {
        Object.entries(parsedList).forEach(([id, item]: any) => {
          map[id] = parseUpdate(item);
        });
      }
      // stash and notify listeners
      Object.assign(latestPayload, map);
      listeners.forEach((l) => l(map));
      error = null;
    } catch (err: any) {
      console.warn("stream fetchLatest error:", err);
      error = String(err?.message ?? err);
    } finally {
      isLoading = false;
    }
  }

  function start() {
    // already open?
    if (sse) return;
    // try HermesClient helper first (might throw)
    try {
      // @ts-ignore - hermes client helper may exist
      sse = hermes.getStreamingPriceUpdates(priceIds);
    } catch (err) {
      // fallback to manual SSE
      const url = new URL("/v2/updates/price/stream", endpoint);
      priceIds.forEach((id) => url.searchParams.append("ids[]", id));
      sse = new EventSource(url.toString());
    }

    if (!sse) {
      error = "Failed to open EventSource";
      notifyAll();
      return;
    }

    sse.onopen = () => {
      backoffMs = DEFAULT_BACKOFF;
      isConnected = true;
      error = null;
      notifyAll();
    };

    sse.onmessage = (evt: MessageEvent) => {
      try {
        const data = JSON.parse(evt.data);
        const payloadArray = Array.isArray(data)
          ? data
          : Array.isArray(data.parsed)
          ? data.parsed
          : Array.isArray(data.updates)
          ? data.updates
          : [data];

        const map: Record<string, any> = {};
        payloadArray.forEach((entry: any) => {
          const entryShape = entry?.parsed ? entry.parsed : entry;
          const id = entry?.id ?? entryShape?.id ?? entryShape?.price_id ?? entryShape?.priceId;
          if (id) {
            map[id] = parseUpdate(entry);
          } else {
            if (payloadArray.length === 1 && priceIds.length === 1) {
              map[priceIds[0]] = parseUpdate(entry);
            } else {
              const key = `unknown_${Date.now()}`;
              map[key] = { raw: entry };
            }
          }
        });

        Object.assign(latestPayload, map);
        listeners.forEach((l) => l(map));
      } catch (e) {
        console.warn("Failed to parse Hermes SSE message", e, evt.data);
      }
    };

    sse.onerror = () => {
      isConnected = false;
      notifyAll();
      try {
        sse?.close();
      } catch {}
      sse = null;
      if (backoffMs > MAX_BACKOFF) backoffMs = MAX_BACKOFF;
      setTimeout(() => {
        backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF);
        if (listeners.size > 0) start();
      }, backoffMs);
    };
  }

  function stop() {
    try {
      sse?.close();
    } catch {}
    sse = null;
    isConnected = false;
  }

  function notifyAll() {
    // provide a shallow copy so listeners can't mutate internals
    const copy = { ...latestPayload };
    listeners.forEach((l) => {
      try {
        l(copy);
      } catch (e) {
        console.warn("listener error", e);
      }
    });
  }

  const entry: StreamEntry = {
    hermes,
    sse,
    listeners,
    isConnected,
    isLoading,
    error,
    backoffMs,
    priceIds: [...priceIds].sort(),
    endpoint,
    latestPayload,
    start,
    stop,
    fetchLatest,
  };

  STREAMS.set(key, entry);
  return entry;
}

/* ---------------------------
   Hook: usePythPrices
   - subscribes to the shared stream entry
   --------------------------- */

type UsePythOptions = {
  endpoint?: string;
  priceIds?: string[];
  reconnect?: boolean; // currently unused because manager handles backoff
  maxBackoffMs?: number;
};

export function usePythPrices({
  endpoint = "https://hermes.pyth.network",
  priceIds = Object.values(PRICE_IDS),
  reconnect = true,
  maxBackoffMs = MAX_BACKOFF,
}: UsePythOptions = {}) {
  const canonicalIds = [...priceIds].sort();
  const key = streamKey(endpoint, canonicalIds);

  // local reactive state
  const [prices, setPrices] = useState<Record<string, PythPrice>>({});
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<StreamEntry | null>(null);

  useEffect(() => {
    // get-or-create shared stream
    const stream = getOrCreateStream(endpoint, canonicalIds);
    streamRef.current = stream;

    // listener receives incremental map of updates (id->PythPrice-like)
    const listener: Listener = (updates) => {
      // merge into local state
      setPrices((prev) => {
        const next = { ...prev };
        Object.entries(updates).forEach(([id, entry]) => {
          const parsed = parseUpdate(entry.raw ?? entry);
          next[id] = parsed;
        });
        return next;
      });
      // update connection/loading/error flags from shared stream
      setIsConnected(Boolean(stream.sse));
      setIsLoading(Boolean(stream.isLoading));
      setError(stream.error ?? null);
    };

    // subscribe
    stream.listeners.add(listener);
    // immediately populate with any cached/latest payload
    if (Object.keys(stream.latestPayload).length > 0) {
      listener(stream.latestPayload);
    }

    // ensure stream running when first listener added
    if (stream.listeners.size > 0) {
      try {
        stream.start();
      } catch (e) {
        console.warn("stream.start failed", e);
      }
    }

    // initial REST fetch to seed prices
    (async () => {
      setIsLoading(true);
      await stream.fetchLatest().catch((e) => {
        // fetchLatest writes into stream.latestPayload and will call listeners indirectly
        console.warn("fetchLatest on stream failed", e);
      });
      setIsLoading(false);
    })();

    return () => {
      // unsubscribe
      stream.listeners.delete(listener);
      // if no more listeners, tear down stream to save resources
      if (stream.listeners.size === 0) {
        try {
          stream.stop();
        } catch (e) {
          console.warn("stream.stop failed", e);
        }
        // also remove from STREAMS map so a future hook can recreate fresh
        STREAMS.delete(key);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, canonicalIds.join(",")]);

  // helpers exposed by hook: refresh/start/stop use the shared stream entry if available
  const refresh = async () => {
    const stream = streamRef.current ?? getOrCreateStream(endpoint, canonicalIds);
    try {
      await stream.fetchLatest();
    } catch (e) {
      console.warn("refresh failed", e);
      throw e;
    }
  };

  const startStreaming = () => {
    const stream = streamRef.current ?? getOrCreateStream(endpoint, canonicalIds);
    stream.start();
  };

  const stopStreaming = () => {
    const stream = streamRef.current ?? getOrCreateStream(endpoint, canonicalIds);
    stream.stop();
  };

  // Return prices keyed by symbol when possible (fallback to id)
  const bySymbol = Object.entries(prices).reduce((acc: Record<string, PythPrice>, [id, val]) => {
    const symbol = ID_TO_SYMBOL[id] || id;
    acc[symbol] = val;
    return acc;
  }, {});

  return {
    prices: bySymbol,
    isConnected,
    isLoading,
    error,
    refresh,
    startStreaming,
    stopStreaming,
  };
}

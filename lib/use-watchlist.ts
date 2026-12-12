"use client";

import { useCallback, useEffect, useState } from "react";

const KEY = "nws.watchlist.v1";
const EVENT = "nws:watchlist-change";

function readLocal(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((symbol): symbol is string => typeof symbol === "string") : [];
  } catch {
    return [];
  }
}

function writeLocal(symbols: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(symbols));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Browser storage may be unavailable or full.
  }
}

export function useWatchlist() {
  const [symbols, setSymbols] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSymbols(readLocal());
    setReady(true);
    const sync = () => setSymbols(readLocal());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = useCallback((symbol: string) => {
    const next = symbols.includes(symbol)
      ? symbols.filter((item) => item !== symbol)
      : [...symbols, symbol];
    setSymbols(next);
    writeLocal(next);
  }, [symbols]);

  const has = useCallback((symbol: string) => symbols.includes(symbol), [symbols]);
  return { symbols, ready, toggle, has };
}

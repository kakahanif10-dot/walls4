"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import useSWR from "swr";
import { X } from "lucide-react";
import { getLifetimeCheckoutUrl } from "@/lib/whop-checkout-links";

type SessionStatus = { authenticated: boolean; isMember: boolean };
type WhopContextValue = {
  isUnlocked: boolean;
  isAuthenticated: boolean;
  hasCheckedStorage: boolean;
  openWhopModal: (deskName?: string, targetHref?: string) => void;
  closeWhopModal: () => void;
  isModalOpen: boolean;
  signOut: () => Promise<void>;
};

const WhopContext = createContext<WhopContextValue>({ isUnlocked: false, isAuthenticated: false, hasCheckedStorage: false, openWhopModal: () => {}, closeWhopModal: () => {}, isModalOpen: false, signOut: async () => {} });

export function WhopProvider({ children }: { children: ReactNode }) {
  const { data, error, mutate } = useSWR<SessionStatus>("/api/auth/session", async (url: string) => {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load session");
    return response.json();
  }, { revalidateOnFocus: true, refreshInterval: 5 * 60 * 1000 });
  const [isModalOpen, setModalOpen] = useState(false);
  const [deskName, setDeskName] = useState("Lifetime Premium");
  const openWhopModal = useCallback((name?: string) => { setDeskName(name || "Lifetime Premium"); setModalOpen(true); }, []);
  const closeWhopModal = useCallback(() => setModalOpen(false), []);
  const signOut = useCallback(async () => {
    const response = await fetch("/api/auth/session", { method: "DELETE" });
    if (response.ok) { await mutate({ authenticated: false, isMember: false }, false); window.location.assign("/"); }
  }, [mutate]);
  const checkout = getLifetimeCheckoutUrl();

  return <WhopContext.Provider value={{ isUnlocked: data?.isMember === true, isAuthenticated: data?.authenticated === true, hasCheckedStorage: Boolean(data || error), openWhopModal, closeWhopModal, isModalOpen, signOut }}>
    {children}
    {isModalOpen && <div className="fixed inset-0 z-[110] flex items-center justify-center bg-ink-950/90 p-4" onClick={(event) => { if (event.target === event.currentTarget) closeWhopModal(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="access-dialog-title" className="relative w-full max-w-md rounded-2xl border border-line bg-ink-900 p-7 shadow-2xl">
        <button type="button" aria-label="Close access dialog" onClick={closeWhopModal} className="absolute right-5 top-5 text-muted hover:text-bone"><X className="h-5 w-5" /></button>
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">Membership &amp; access</p>
        <h2 id="access-dialog-title" className="mt-3 font-display text-3xl text-bone">Unlock the full platform</h2>
        <p className="mt-4 text-sm leading-relaxed text-muted">Get lifetime access to {deskName === "Lifetime Premium" ? "research, market tools and the Academy" : deskName}, with a single Whop purchase.</p>
        <div className="mt-7 flex flex-col gap-3">
          {checkout && <a href={checkout} target="_blank" rel="noopener noreferrer" className="rounded-full bg-gold px-5 py-3 text-center text-sm font-semibold text-ink-950 hover:bg-gold-bright">Get lifetime access</a>}
          <Link href="/login" onClick={closeWhopModal} className="rounded-full border border-line px-5 py-3 text-center text-sm font-semibold text-bone hover:border-gold">Already a member? Sign in</Link>
        </div>
      </div>
    </div>}
  </WhopContext.Provider>;
}

export function useWhop() { return useContext(WhopContext); }

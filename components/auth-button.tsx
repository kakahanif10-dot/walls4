"use client";

import Link from "next/link";
import { useWhop } from "@/lib/whop-context";

export default function AuthButton() {
  const { isAuthenticated, isUnlocked, openWhopModal } = useWhop();
  return <div className="inline-flex items-center gap-2">
    <Link href={isAuthenticated ? "/dashboard" : "/login"} className="inline-flex items-center rounded-full border border-line px-4 py-2 text-xs font-semibold text-bone transition hover:border-gold hover:text-gold-bright">
      {isAuthenticated ? "Dashboard" : "Log in"}
    </Link>
    {!isUnlocked && <button type="button" onClick={() => openWhopModal()} className="hidden items-center rounded-full border border-gold/35 bg-ink-900 px-4 py-2 text-xs font-semibold text-gold-bright transition hover:border-gold sm:inline-flex">Unlock access</button>}
  </div>;
}

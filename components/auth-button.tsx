"use client";

import { ShieldCheck } from "lucide-react";
import { useWhop } from "@/lib/whop-context";

export default function AuthButton() {
  const { isUnlocked, openWhopModal } = useWhop();

  return (
    <button
      type="button"
      onClick={() => openWhopModal(isUnlocked ? "Manage Lifetime Access" : "Unlock Lifetime Access")}
      className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-ink-900 px-4 py-2 text-xs font-semibold text-bone transition hover:border-gold hover:text-gold-bright"
      aria-label={isUnlocked ? "Lifetime access is active" : "Verify Whop purchase or unlock access"}
    >
      <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
      {isUnlocked ? "Lifetime active" : "Unlock access"}
    </button>
  );
}

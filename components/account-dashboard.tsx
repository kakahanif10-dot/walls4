"use client";

import Link from "next/link";
import { useWhop } from "@/lib/whop-context";
import { getLifetimeCheckoutUrl } from "@/lib/whop-checkout-links";

export default function AccountDashboard() {
  const { isUnlocked, hasCheckedStorage, signOut } = useWhop();
  const checkout = getLifetimeCheckoutUrl();
  if (!hasCheckedStorage) return <p className="text-sm text-muted">Checking your membership…</p>;
  return <div className="flex flex-col gap-6">
    <div className="rounded-2xl border border-line bg-ink-900 p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-gold">Membership status</p>
      <h2 className="mt-3 font-display text-2xl text-bone">{isUnlocked ? "Lifetime access is active" : "Your account is ready"}</h2>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">{isUnlocked ? "Your membership is verified. Explore the research, market tools and Academy included with your access." : "You are signed in. Upgrade to lifetime access to explore premium research, tools and courses."}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {isUnlocked ? <Link href="/markets" className="rounded-full bg-gold px-5 py-3 text-sm font-semibold text-ink-950">Explore the markets</Link> : checkout ? <a href={checkout} target="_blank" rel="noopener noreferrer" className="rounded-full bg-gold px-5 py-3 text-sm font-semibold text-ink-950">Get lifetime access</a> : <Link href="/pricing" className="rounded-full bg-gold px-5 py-3 text-sm font-semibold text-ink-950">View membership</Link>}
        <button type="button" onClick={() => void signOut()} className="rounded-full border border-line px-5 py-3 text-sm font-semibold text-bone hover:border-gold">Log out</button>
      </div>
    </div>
  </div>;
}

import Link from "next/link";
import LoginForm from "@/components/login-form";
import { missingEnv, authEnv } from "@/src/lib/env";
import { getLifetimeCheckoutUrl } from "@/lib/whop-checkout-links";

export const dynamic = "force-dynamic";
export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const missing = missingEnv();
  const invalidSecret = !missing.includes("SESSION_SECRET") && new TextEncoder().encode(authEnv().sessionSecret).length < 32;
  const { error } = await searchParams;
  const checkout = getLifetimeCheckoutUrl();
  return <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-5 py-16">
    <div className="rounded-2xl border border-line bg-ink-900 p-7 shadow-2xl sm:p-10">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">NextWallStreet membership</p>
      <h1 className="mt-3 font-display text-4xl text-bone">Welcome back.</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">Sign in with your Whop account or your license key to access your dashboard.</p>
      {missing.length > 0 && <p role="alert" className="mt-5 rounded-xl border border-down/40 p-3 text-sm text-down">Missing environment variables: {missing.join(", ")}</p>}
      {invalidSecret && <p role="alert" className="mt-5 text-sm text-down">SESSION_SECRET must be at least 32 bytes.</p>}
      {error && <p role="alert" className="mt-5 text-sm text-down">{error === "config" ? "Whop login is not configured yet." : "Whop login could not be completed. Please try again."}</p>}
      <div className="mt-8"><LoginForm disabled={missing.length > 0 || invalidSecret} /></div>
      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <a href="/api/auth/whop" className="block rounded-full border border-line px-5 py-3 text-center text-sm font-semibold text-bone transition hover:border-gold">Log in with Whop</a>
      <p className="mt-8 text-center text-sm text-muted">New here? {checkout ? <a href={checkout} target="_blank" rel="noopener noreferrer" className="font-semibold text-gold-bright hover:underline">Get lifetime access</a> : <Link href="/pricing" className="font-semibold text-gold-bright hover:underline">View membership</Link>}</p>
    </div>
  </div>;
}

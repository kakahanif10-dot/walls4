"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSWRConfig } from "swr";

export default function LoginForm({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const [key, setKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/auth/verify-key", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ licenseKey: key }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "Unable to verify your license."); return; }
      await mutate("/api/auth/session");
      router.push("/dashboard"); router.refresh();
    } catch { setError("Unable to connect. Please try again."); }
    finally { setLoading(false); }
  }
  return <form onSubmit={submit} className="flex flex-col gap-3">
    <label htmlFor="license-key" className="text-sm font-semibold text-bone">Whop license key</label>
    <input id="license-key" type="text" autoComplete="off" spellCheck={false} value={key} onChange={(event) => setKey(event.target.value)} maxLength={256} required placeholder="Enter your license key" className="w-full rounded-xl border border-line bg-ink-950 px-4 py-3 text-sm text-bone outline-none placeholder:text-muted focus:border-gold" />
    {error && <p role="alert" className="text-sm text-down">{error}</p>}
    <button type="submit" disabled={disabled || loading} className="rounded-full bg-gold px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-gold-bright disabled:opacity-50">{loading ? "Verifying…" : "Continue with license key"}</button>
  </form>;
}

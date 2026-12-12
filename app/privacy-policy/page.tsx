import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How NextWallStreet handles browser-stored preferences and Whop purchase verification.",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16 text-bone">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold">NextWallStreet · Legal</p>
      <h1 className="mt-3 font-display text-4xl">Privacy Policy</h1>
      <p className="mt-3 text-sm text-muted">Effective November 14, 2026</p>
      <div className="mt-10 space-y-7 text-sm leading-7 text-muted">
        <section><h2 className="text-lg font-semibold text-bone">Information we handle</h2><p>Watchlists, Academy progress, trade ideas, and calculator preferences are stored in your browser on the device where you use the site. They are not uploaded or synchronized across devices. When you purchase access, Whop processes the payment and provides membership information used to verify access.</p></section>
        <section><h2 className="text-lg font-semibold text-bone">How information is used</h2><p>Browser-stored preferences support your current experience and are not used to place trades. The server sends Whop membership identifiers to Whop to verify that the membership is active for the configured product. The site stores a signed, HttpOnly access cookie after verification; it does not store your Whop license key.</p></section>
        <section><h2 className="text-lg font-semibold text-bone">Service providers and retention</h2><p>Whop processes purchases and is queried to verify membership status. Local browser data remains until you clear site data or remove it within the browser. Whop retains payment and membership records under its own policies and applicable requirements.</p></section>
        <section><h2 className="text-lg font-semibold text-bone">Your choices and contact</h2><p>You may use the public portions of the site without purchasing access. You can clear local preferences by deleting this site&apos;s browser storage. For purchase or privacy requests, email <a className="text-gold-bright underline" href="mailto:support@nextwallstreet.com">support@nextwallstreet.com</a>.</p></section>
        <p className="rounded-xl border border-gold/20 bg-ink-900 p-4 text-xs">This policy is a product disclosure and should be reviewed by qualified counsel for your operating jurisdictions before production use.</p>
      </div>
    </article>
  );
}

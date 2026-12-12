import AccountDashboard from "@/components/account-dashboard";

export const metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return <div className="mx-auto min-h-[65vh] max-w-5xl px-5 py-16">
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Your account</p>
    <h1 className="mt-3 font-display text-4xl text-bone">Dashboard</h1>
    <p className="mb-8 mt-3 text-sm text-muted">Manage your access to NextWallStreet.</p>
    <AccountDashboard />
  </div>;
}

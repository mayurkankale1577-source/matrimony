import Link from "next/link";
import { getAdminAccountSummary } from "@/services/user.service";

export default async function AdminPaymentsPage() {
  const summary = await getAdminAccountSummary();

  return (
    <div className="min-w-0">
      <header className="mb-6 rounded-xl bg-white p-6 shadow">
        <h1 className="text-3xl font-bold">Payment Overview</h1>
        <p className="mt-2 text-gray-600">Membership status currently stored on member accounts.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl bg-white p-6 shadow">
          <p className="text-sm text-gray-500">Registered accounts</p>
          <p className="mt-2 text-3xl font-bold">{summary.totalUsers}</p>
        </section>
        <section className="rounded-xl bg-white p-6 shadow">
          <p className="text-sm text-gray-500">Accounts marked premium</p>
          <p className="mt-2 text-3xl font-bold text-pink-600">{summary.premiumUsers}</p>
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
        <h2 className="font-bold">Transaction history is not available yet</h2>
        <p className="mt-2 text-sm leading-6">
          The current database has no payment ledger, and checkout does not save verified transaction records. This page therefore shows membership flags only; it does not claim these accounts were paid. Once the approved gateway is integrated, its verified payments can be recorded and listed here.
        </p>
        <Link href="/dashboard/admin/premium-users" className="mt-4 inline-block font-semibold text-pink-700 hover:underline">
          View premium accounts →
        </Link>
      </section>

      <Link href="/dashboard" className="mt-5 inline-block text-sm font-medium text-pink-700 hover:underline">← Dashboard</Link>
    </div>
  );
}

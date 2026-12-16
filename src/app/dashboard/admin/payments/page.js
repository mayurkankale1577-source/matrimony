import Link from "next/link";
import { getAdminAccountSummary } from "@/services/user.service";
import db from "@/lib/db";

export default async function AdminPaymentsPage() {
  const summary = await getAdminAccountSummary();
  let orders = [];
  try {
    const [rows] = await db.query(
      `SELECT payment_orders.order_id, payment_orders.amount, payment_orders.currency,
              payment_orders.status, payment_orders.created_at, payment_orders.paid_at,
              users.full_name, users.email
       FROM payment_orders
       LEFT JOIN users ON users.id = payment_orders.user_id
       ORDER BY payment_orders.created_at DESC LIMIT 100`
    );
    orders = rows;
  } catch (error) {
    console.error("Payment history lookup failed:", error.code || error.message);
  }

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

      <section className="mt-6 overflow-hidden rounded-xl bg-white shadow">
        <div className="border-b p-5">
          <h2 className="font-bold">Recent Cashfree orders</h2>
          <p className="mt-1 text-sm text-gray-600">The order becomes Premium only after Cashfree confirms it as paid.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr><th className="p-4">Member</th><th className="p-4">Order</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Created</th></tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.order_id} className="border-t">
                  <td className="p-4">{order.full_name || order.email || "Member"}</td>
                  <td className="p-4 font-mono text-xs">{order.order_id}</td>
                  <td className="p-4">₹{Number(order.amount).toFixed(2)} {order.currency}</td>
                  <td className="p-4"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${order.status === "PAID" ? "bg-emerald-100 text-emerald-800" : order.status === "FAILED" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>{order.status}</span></td>
                  <td className="p-4">{new Date(order.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                </tr>
              ))}
              {!orders.length && <tr><td colSpan="5" className="p-8 text-center text-gray-500">No payment orders yet. Apply the database migration before taking payments.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t p-5">
          <Link href="/dashboard/admin/premium-users" className="font-semibold text-pink-700 hover:underline">View premium accounts →</Link>
        </div>
      </section>

      <Link href="/dashboard" className="mt-5 inline-block text-sm font-medium text-pink-700 hover:underline">← Dashboard</Link>
    </div>
  );
}

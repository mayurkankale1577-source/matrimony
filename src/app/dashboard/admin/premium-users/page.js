import Link from "next/link";
import { getPremiumUsers } from "@/services/user.service";
import AdminPagination from "@/app/dashboard/admin/_components/AdminPagination";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN");
}

function isExpired(value) {
  return value ? new Date(value).getTime() < Date.now() : false;
}

export default async function AdminPremiumUsersPage({ searchParams }) {
  const params = await searchParams;
  const page = Math.max(Number(params?.page) || 1, 1);
  const result = await getPremiumUsers(page, 10);

  return (
    <div className="min-w-0">
      <header className="mb-6 rounded-xl bg-white p-6 shadow">
        <h1 className="text-3xl font-bold">Premium Users</h1>
        <p className="mt-2 text-gray-600">{result.total} accounts marked as premium</p>
      </header>

      <div className="overflow-hidden rounded-xl bg-white shadow">
        <div className="overflow-x-auto">
          <table className="min-w-[700px] w-full text-left text-sm">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="p-4">ID</th>
                <th className="p-4">Member</th>
                <th className="p-4">Email</th>
                <th className="p-4">Premium expiry</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {result.users.map((user) => {
                const expired = isExpired(user.premium_expiry);
                return (
                  <tr key={user.id} className="border-t">
                    <td className="p-4">{user.id}</td>
                    <td className="p-4 font-medium">{user.full_name || "—"}</td>
                    <td className="p-4">{user.email}</td>
                    <td className="p-4">{formatDate(user.premium_expiry)}</td>
                    <td className="p-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${expired ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>
                        {expired ? "Expired" : "Active"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!result.users.length && <p className="p-8 text-center text-gray-500">No premium users found.</p>}
      </div>

      <AdminPagination currentPage={result.currentPage} totalPages={result.totalPages} basePath="/dashboard/admin/premium-users" />
      <Link href="/dashboard" className="mt-5 inline-block text-sm font-medium text-pink-700 hover:underline">← Dashboard</Link>
    </div>
  );
}

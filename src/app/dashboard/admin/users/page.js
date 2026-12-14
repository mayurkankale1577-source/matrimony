import AdminUsersTable from "../_components/AdminUsersTable";
import { getAllUsers } from "@/services/user.service";

export default async function AdminUsersPage({ searchParams }) {
  const params = await searchParams;
  const requestedPage = Number(params?.page) || 1;
  const search = typeof params?.q === "string" ? params.q.trim().slice(0, 100) : "";
  const result = await getAllUsers(requestedPage, 10, search);
  const adminCount = result.users.filter((user) => user.role === "admin").length;
  const memberCount = result.users.length - adminCount;

  return (
    <main className="min-h-[70vh] bg-slate-50">
      <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6 px-4 py-8 pb-10 sm:px-6 lg:px-8">
      <header className="rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-fuchsia-950 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pink-200">Admin management</p>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Manage users</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Review registered accounts and remove a member account when necessary.</p>
          </div>
          <span className="w-fit rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm">{result.total} total accounts</span>
        </div>
      </header>

      <section aria-label="User account summary" className="grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total matching</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{result.total}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Members on this page</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{memberCount}</p>
        </article>
        <article className="rounded-2xl border border-violet-100 bg-violet-50 p-5 shadow-sm">
          <p className="text-sm text-violet-700">Protected admins on this page</p>
          <p className="mt-2 text-3xl font-bold text-violet-950">{adminCount}</p>
        </article>
      </section>

      <AdminUsersTable
        users={result.users}
        total={result.total}
        page={result.currentPage}
        totalPages={result.totalPages}
        search={search}
      />
      </div>
    </main>
  );
}

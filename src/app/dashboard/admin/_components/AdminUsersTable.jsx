"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

function joinedDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function PaginationArrow({ direction }) {
  const left = direction === "left";
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 shrink-0">
      {left ? (
        <path d="M12.5 4.5 7 10l5.5 5.5M7.5 10H17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="m7.5 4.5 5.5 5.5-5.5 5.5M12.5 10H3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export default function AdminUsersTable({ users, total, page, totalPages, search }) {
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState(null);
  const [premiumUser, setPremiumUser] = useState(null);
  const [busy, setBusy] = useState(false);
  const [premiumBusy, setPremiumBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function deleteUser() {
    if (!selectedUser || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not delete this user.");
      setMessage(result.message || "User deleted.");
      setSelectedUser(null);
      router.refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function grantPremium() {
    if (!premiumUser || premiumBusy) return;
    setPremiumBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/users/${premiumUser.id}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "grant_premium" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not grant Premium.");
      setMessage(`${result.message} ${premiumUser.full_name || premiumUser.email}`);
      setPremiumUser(null);
      router.refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setPremiumBusy(false);
    }
  }

  function pageHref(nextPage) {
    const query = new URLSearchParams();
    query.set("page", String(nextPage));
    if (search) query.set("q", search);
    return `?${query.toString()}`;
  }

  return (
    <>
      {(message || error) && (
        <p role="status" className={`mb-4 rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
          {error || message}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Registered accounts</h2>
            <p className="mt-1 text-sm text-slate-500">Admins are protected from deletion. Search by name, email, or ID.</p>
          </div>
          <form action="" className="flex w-full gap-2 sm:max-w-md">
            <input type="hidden" name="page" value="1" />
            <label className="sr-only" htmlFor="admin-user-search">Search users</label>
            <input id="admin-user-search" name="q" defaultValue={search} placeholder="Search name, email, or ID" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-100" />
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">Search</button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Member</th>
                <th className="px-5 py-3">Gender</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Premium</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => {
                const isAdmin = user.role === "admin";
                const hasPremium = Number(user.is_premium) === 1;
                const isPremiumActive = hasPremium && Number(user.premium_active) === 1;
                return (
                  <tr key={user.id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-900">{user.full_name || "Unnamed member"}</div>
                      <div className="mt-1 text-xs text-slate-500">{user.email} <span className="text-slate-300">·</span> ID {user.id}</div>
                    </td>
                    <td className="px-5 py-4 capitalize text-slate-600">{user.gender || "—"}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isAdmin ? "bg-violet-100 text-violet-800" : "bg-slate-100 text-slate-700"}`}>
                        {isAdmin ? "Admin" : "Member"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${isPremiumActive ? "bg-amber-100 text-amber-800" : hasPremium ? "bg-orange-100 text-orange-800" : "bg-slate-100 text-slate-500"}`}>
                        {isPremiumActive ? "Premium" : hasPremium ? "Expired" : "Free"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{joinedDate(user.created_at)}</td>
                    <td className="px-5 py-4 text-right">
                      {isAdmin ? (
                        <span className="text-xs text-slate-400">Protected</span>
                      ) : (
                        <div className="flex justify-end gap-2">
                          <button onClick={() => { setError(""); setPremiumUser(user); }} className="cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100">
                            {isPremiumActive ? "Extend 12 months" : "Give 12 months Premium"}
                          </button>
                          <button onClick={() => { setError(""); setSelectedUser(user); }} className="cursor-pointer rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-50">
                            Delete user
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-14 text-center text-slate-500">No users match this search.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 px-5 py-4 sm:grid-cols-3 sm:items-center">
          <p className="text-center text-sm text-slate-500 sm:text-left">{total} account{total === 1 ? "" : "s"} found</p>
          {totalPages > 1 ? <nav aria-label="User pages" className="flex items-center justify-center gap-2">
            {page > 1 ? (
              <Link aria-label="Previous page" href={pageHref(page - 1)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
                <PaginationArrow direction="left" /><span className="hidden sm:inline">Previous</span>
              </Link>
            ) : (
              <span aria-disabled="true" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 text-sm text-slate-300">
                <PaginationArrow direction="left" /><span className="hidden sm:inline">Previous</span>
              </span>
            )}
            <span className="inline-flex h-10 min-w-20 items-center justify-center rounded-xl bg-slate-100 px-3 text-sm font-medium text-slate-600">{page} / {totalPages}</span>
            {page < totalPages ? (
              <Link aria-label="Next page" href={pageHref(page + 1)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
                <span className="hidden sm:inline">Next</span><PaginationArrow direction="right" />
              </Link>
            ) : (
              <span aria-disabled="true" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 text-sm text-slate-300">
                <span className="hidden sm:inline">Next</span><PaginationArrow direction="right" />
              </span>
            )}
          </nav> : <span className="hidden sm:block" aria-hidden="true" />}
          <span className="hidden sm:block" aria-hidden="true" />
        </div>
      </section>

      {selectedUser && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setSelectedUser(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="delete-user-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
          <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-red-100 text-xl text-red-700" aria-hidden="true">!</div>
          <h2 id="delete-user-title" className="text-xl font-bold text-slate-900">Delete this account?</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">This permanently deletes <strong>{selectedUser.full_name || selectedUser.email}</strong>, their profile, photos and related account activity. This action cannot be undone.</p>
          <div className="mt-6 flex justify-end gap-3">
            <button disabled={busy} onClick={() => setSelectedUser(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">Cancel</button>
            <button disabled={busy} onClick={deleteUser} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">{busy ? "Deleting…" : "Delete account"}</button>
          </div>
        </section>
      </div>}

      {premiumUser && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !premiumBusy) setPremiumUser(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="grant-premium-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
          <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-amber-100 text-xl" aria-hidden="true">★</div>
          <h2 id="grant-premium-title" className="text-xl font-bold text-slate-900">Grant Premium access?</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            <strong>{premiumUser.full_name || premiumUser.email}</strong> will receive 12 months of Premium access. If they already have an unexpired membership, 12 months will be added to its expiry date. No payment will be collected.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button disabled={premiumBusy} onClick={() => setPremiumUser(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">Cancel</button>
            <button disabled={premiumBusy} onClick={grantPremium} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60">{premiumBusy ? "Saving…" : "Grant 12 months"}</button>
          </div>
        </section>
      </div>}
    </>
  );
}

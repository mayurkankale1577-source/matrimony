import Link from "next/link";
import { getAllProfiles } from "@/services/user.service";
import AdminPagination from "@/app/dashboard/admin/_components/AdminPagination";

export default async function AdminProfilesPage({ searchParams }) {
  const params = await searchParams;
  const page = Math.max(Number(params?.page) || 1, 1);
  const query = String(params?.q || "").trim().slice(0, 100);
  const result = await getAllProfiles(page, 10, query);

  return (
    <main className="min-h-[70vh] bg-slate-50">
      <div className="mx-auto w-full max-w-7xl min-w-0 px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-pink-600">Admin management</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Manage profiles</h1>
            <p className="mt-2 text-sm text-slate-500">{result.total} member profiles</p>
          </div>
          <form action="/dashboard/admin/profiles" className="flex w-full gap-2 sm:max-w-lg">
            <label className="sr-only" htmlFor="profile-search">Search profiles</label>
            <input
              id="profile-search"
              name="q"
              defaultValue={query}
              placeholder="Search name, email or district"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-pink-500 focus:ring-4 focus:ring-pink-100"
            />
            <button className="inline-flex shrink-0 items-center justify-center rounded-xl bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-700 focus:outline-none focus:ring-4 focus:ring-pink-200">
              Search
            </button>
          </form>
        </div>
      </header>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">Member profiles</h2>
            <p className="mt-1 text-xs text-slate-500">Profile details are shown in a scrollable table on smaller screens.</p>
          </div>
          <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 sm:inline-flex">
            {result.total} total
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] table-auto text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-semibold">Member</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Email</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Gender</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">District</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Education</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Occupation</th>
                <th scope="col" className="px-5 py-3.5 text-right font-semibold">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.profiles.map((profile) => (
                <tr key={profile.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-900">{profile.full_name || "Unnamed member"}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">{profile.email || "—"}</td>
                  <td className="whitespace-nowrap px-5 py-4 capitalize text-slate-600">{profile.gender || "—"}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600">{profile.district || "—"}</td>
                  <td className="max-w-48 truncate px-5 py-4 text-slate-600" title={profile.education || "—"}>{profile.education || "—"}</td>
                  <td className="max-w-48 truncate px-5 py-4 text-slate-600" title={profile.occupation || "—"}>{profile.occupation || "—"}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <Link href={`/profile/${profile.id}`} className="inline-flex items-center justify-center rounded-lg border border-pink-200 px-3.5 py-2 text-xs font-semibold text-pink-700 transition hover:border-pink-300 hover:bg-pink-50">
                      View profile
                    </Link>
                  </td>
                </tr>
              ))}
              {result.profiles.length === 0 && (
                <tr><td colSpan={7} className="px-5 py-14 text-center text-slate-500">No profiles match this search.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 px-5 py-4 sm:grid-cols-3 sm:items-center">
          <p className="text-center text-sm text-slate-500 sm:text-left">Showing {result.profiles.length} of {result.total} profiles</p>
          <div className="justify-self-center">
            <AdminPagination currentPage={result.currentPage} totalPages={result.totalPages} basePath="/dashboard/admin/profiles" query={query} />
          </div>
          <span className="hidden sm:block" aria-hidden="true" />
        </div>
      </section>

      <Link href="/dashboard" className="mt-6 inline-flex items-center gap-2 rounded-lg px-1 py-2 text-sm font-medium text-slate-600 transition hover:text-pink-700 focus:outline-none focus:ring-2 focus:ring-pink-300">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4"><path d="M12.5 4.5 7 10l5.5 5.5M7.5 10H17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Back to dashboard
      </Link>
      </div>
    </main>
  );
}

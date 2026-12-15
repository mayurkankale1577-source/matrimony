import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";

export default async function MessagesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const currentUser = token ? verifyToken(token) : null;
  if (!currentUser) redirect("/login");

  let conversations = [];

  if (!currentUser.isDemo) {
    try {
      const [rows] = await db.query(
        `SELECT DISTINCT users.id, users.full_name
         FROM messages
         INNER JOIN users ON users.id = messages.sender_id OR users.id = messages.receiver_id
         INNER JOIN profiles ON profiles.user_id = users.id
         WHERE (messages.sender_id = ? OR messages.receiver_id = ?)
           AND users.id != ?
           AND (
             profiles.visibility = 'public'
             OR EXISTS (
               SELECT 1 FROM contact_requests AS requests
               WHERE requests.status = 'accepted'
                 AND ((requests.sender_id = ? AND requests.receiver_id = users.id)
                   OR (requests.sender_id = users.id AND requests.receiver_id = ?))
             )
           )
           AND NOT EXISTS (
             SELECT 1 FROM user_blocks AS blocks
             WHERE (blocks.blocker_id = ? AND blocks.blocked_id = users.id)
                OR (blocks.blocker_id = users.id AND blocks.blocked_id = ?)
           )
         ORDER BY users.full_name`,
        [currentUser.id, currentUser.id, currentUser.id, currentUser.id, currentUser.id, currentUser.id, currentUser.id]
      );
      conversations = rows;
    } catch (error) {
      console.error("Messages page database unavailable:", error.code || error.message);
    }
  }

  const emptyTitle = "No message conversations found for now.";
  const emptyDescription = "Your conversations will appear here when you start messaging a profile.";

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">Your activity</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">💬 Messages</h1>
          <p className="mt-2 text-sm text-slate-500">Your conversations with other members.</p>
        </header>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {conversations.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-violet-50 text-2xl" aria-hidden="true">💬</div>
              <h2 className="mt-4 text-xl font-semibold text-slate-900">{emptyTitle}</h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{emptyDescription}</p>
              <Link href="/" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-700">
                Browse profiles
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <Link href={`/dashboard/messages/${conversation.id}`} className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-pink-100 font-semibold text-pink-700" aria-hidden="true">
                      {(conversation.full_name || "M").slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-slate-900">{conversation.full_name || "Member"}</span>
                      <span className="mt-1 block text-sm text-slate-500">Open conversation</span>
                    </span>
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5 shrink-0 text-slate-400"><path d="m7.5 4.5 5.5 5.5-5.5 5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

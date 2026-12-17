import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { hasActivePremium } from "@/services/user.service";
import { getProfileThumbnailUrl } from "@/lib/profile-image";

export default async function LikesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const user = token ? verifyToken(token) : null;
  if (!user) redirect("/login");

  let isPremium = false;
  let likedUsers = [];

  if (!user.isDemo) {
    try {
      const [membershipRows] = await db.query(
        "SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ? LIMIT 1",
        [user.id]
      );
      isPremium = hasActivePremium(membershipRows[0]);
      const [rows] = await db.query(
        `SELECT users.id, users.full_name, profiles.birth_place, photos.image_url
         FROM likes
         INNER JOIN users ON users.id = likes.to_user_id
         LEFT JOIN profiles ON profiles.user_id = users.id
         LEFT JOIN photos ON photos.user_id = users.id AND photos.is_primary = 1
         WHERE likes.from_user_id = ?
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
         ORDER BY likes.id DESC`,
        [user.id, user.id, user.id, user.id, user.id]
      );
      likedUsers = rows;
    } catch (error) {
      console.error("Likes page database unavailable:", error.code || error.message);
    }
  }

  const emptyTitle = "No liked profiles found for now.";
  const emptyDescription = "Profiles you like will appear here.";

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">Your activity</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">❤️ People I liked</h1>
          <p className="mt-2 text-sm text-slate-500">Profiles you save will be collected here.</p>
        </header>

        {likedUsers.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-pink-50 text-2xl text-pink-500" aria-hidden="true">♡</div>
            <h2 className="mt-4 text-xl font-semibold text-slate-900">{emptyTitle}</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{emptyDescription}</p>
            <Link href="/" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-pink-700">
              Browse profiles
            </Link>
          </section>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {likedUsers.map((profile) => (
              <article key={profile.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                {profile.image_url ? (
                  <Image src={getProfileThumbnailUrl(profile.image_url, { blurred: !isPremium })} alt="" width={480} height={360} unoptimized sizes="(max-width: 768px) 100vw, 33vw" className="h-64 w-full object-cover" />
                ) : (
                  <div className="flex h-64 items-center justify-center bg-gradient-to-br from-pink-50 to-violet-50 text-5xl text-pink-300" aria-label="No profile photo">♡</div>
                )}
                <div className="p-5">
                  <h2 className="text-lg font-semibold text-slate-900">{profile.full_name || "Member profile"}</h2>
                  <p className="mt-1 text-sm text-slate-500">Birthplace: {profile.birth_place || "Not provided"}</p>
                  <Link href={`/profile/${profile.id}`} className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg border border-pink-200 px-4 py-2 text-sm font-semibold text-pink-700 hover:bg-pink-50">View profile</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

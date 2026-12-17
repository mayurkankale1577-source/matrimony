import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import {
  getInterestedInMe,
} from "@/services/profile.service";
import Link from "next/link";
import Image from "next/image";
import db from "@/lib/db";
import { hasActivePremium } from "@/services/user.service";
import { getProfileThumbnailUrl } from "@/lib/profile-image";

export default async function InterestsPage() {
  const cookieStore =
    await cookies();

  const token =
    cookieStore.get("token")?.value;

  if (!token) {
    redirect("/login");
  }

  const user =
    verifyToken(token);

  let isPremium = false;
  if (!user.isDemo) {
    try {
      const [membershipRows] = await db.query(
        "SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ? LIMIT 1",
        [user.id]
      );
      isPremium = hasActivePremium(membershipRows[0]);
    } catch (error) {
      console.error("Premium status lookup failed:", error.code || error.message);
    }
  }

  const profiles =
    await getInterestedInMe(
      user.id
    );

  return (
    <div className="max-w-6xl mx-auto p-6">

      <h1 className="text-4xl font-bold mb-8">
        💖 People Interested In Me
      </h1>

      {profiles.length === 0 && (
        <div className="bg-white rounded-xl shadow p-6">
          Nobody has shown interest yet.
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-6">

        {profiles.map((profile) => (
          <div
            key={profile.id}
            className="bg-white rounded-xl shadow overflow-hidden"
          >

            {profile.image_url ? (
              <Image src={getProfileThumbnailUrl(profile.image_url, { blurred: !isPremium })} alt="" width={480} height={360} unoptimized sizes="(max-width: 768px) 100vw, 33vw" className="h-72 w-full object-cover" />
            ) : (
              <div className="flex h-72 items-center justify-center bg-pink-50 text-5xl text-pink-300" aria-label="No profile photo">♡</div>
            )}

            <div className="p-4">

              <h2 className="font-bold text-2xl">
                {profile.full_name}
              </h2>

              <p>
                Age: {profile.age}
              </p>

              <p>
                City: {profile.city}
              </p>

              <Link
                href={`/profile/${profile.id}`}
                className="block mt-4 text-center bg-pink-600 text-white py-2 rounded"
              >
                View Profile
              </Link>

            </div>

          </div>
        ))}

      </div>

    </div>
  );
}

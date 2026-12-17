"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import LikeButton from "@/app/components/LikeButton";
import PhoneCallAction from "@/app/components/PhoneCallAction";

function ProfileCard({ profile, isDemo, currentUserId, isLoggedIn, isPremium, likedIds }) {
  const isPrivate = !isDemo && profile.visibility === "private";
  // The home page profile list currently aliases users.id as profile.id; use
  // profile.user_id when present, otherwise compare against that aliased id.
  const profileOwnerId = profile.user_id ?? profile.id;
  const isOwnProfile = Boolean(currentUserId) && Number(currentUserId) === Number(profileOwnerId);
  const profileHref = isDemo ? `/profile/${profile.id}` : `/profile/${profile.id}`;
  const contactHref = `${profileHref}#contact`;
  const needsContactApproval = isPrivate && !profile.contactAllowed;
  const messageHref = !isLoggedIn
    ? "/login"
    : needsContactApproval
      ? contactHref
      : isPremium
        ? `/dashboard/messages/${profile.id}`
        : "/dashboard/premium";
  const phoneNumber = String(profile.mobile || "").replace(/[^\d+]/g, "");

  return (
    <article className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-200">
      {isDemo ? (
        <div className="flex h-72 items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100 text-7xl text-pink-500" aria-label="डेमो प्रोफाइल">♡</div>
      ) : isPrivate ? (
        <div className="flex h-72 items-center justify-center bg-gradient-to-br from-violet-100 to-pink-100 text-7xl text-violet-500" aria-label="खाजगी प्रोफाइल">🔒</div>
      ) : profile.image_url ? (
        <Image
          src={profile.image_url}
          alt={isPremium ? `${profile.full_name} यांचा फोटो` : "Blurred profile photo"}
          width={640}
          height={480}
          unoptimized
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-72 w-full object-cover object-top"
        />
      ) : (
        <div className="flex h-72 items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100 text-7xl text-pink-500" aria-label="Profile photo hidden for privacy">🔒</div>
      )}

      <div className="p-4">
        <h4 className="text-lg font-bold">{profile.full_name}</h4>

        {isPrivate ? (
          <p className="mt-1 text-sm text-violet-700">खाजगी प्रोफाइल · माहिती पाहण्यासाठी विनंती पाठवा</p>
        ) : (
          <>
            <p>जन्मस्थान: {profile.birth_place || "माहिती उपलब्ध नाही"}</p>
            <p>शिक्षण: {profile.education || "माहिती उपलब्ध नाही"}</p>
            <p>व्यवसाय: {profile.occupation || "माहिती उपलब्ध नाही"}</p>
          </>
        )}

        {isDemo ? (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {!isLoggedIn ? (
                <Link href="/login" aria-label="लॉगिन करून आवड दर्शवा" className="flex h-12 items-center gap-2 rounded-lg px-3 hover:bg-pink-50">
                  <span className="text-3xl text-gray-400">♥</span><span>Like</span>
                </Link>
              ) : (
                <button type="button" disabled title="डेमो प्रोफाइलवर Like उपलब्ध नाही" className="flex h-12 cursor-not-allowed items-center gap-2 rounded-lg px-3 text-gray-400">
                  <span className="text-3xl">♥</span><span>Like</span>
                </button>
              )}
              {!isLoggedIn ? (
                <Link href="/login" aria-label="लॉगिन करून संदेश सुविधा वापरा" className="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-300 hover:bg-blue-50"><span className="text-2xl">💬</span></Link>
              ) : (
                <button type="button" disabled title="डेमो प्रोफाइलवर संदेश उपलब्ध नाही" aria-label="डेमोमध्ये संदेश उपलब्ध नाही" className="flex h-12 w-12 cursor-not-allowed items-center justify-center rounded-lg border border-gray-300 opacity-60"><span className="text-2xl">💬</span></button>
              )}
              {!isLoggedIn ? (
                <Link href="/login" aria-label="लॉगिन करून कॉल सुविधा वापरा" className="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-300 hover:bg-green-50"><span className="text-2xl">📞</span></Link>
              ) : (
                <button type="button" disabled title="डेमो प्रोफाइलवर कॉल उपलब्ध नाही" aria-label="डेमोमध्ये कॉल उपलब्ध नाही" className="flex h-12 w-12 cursor-not-allowed items-center justify-center rounded-lg border border-gray-300 opacity-60"><span className="text-2xl">📞</span></button>
              )}
              <Link href={profileHref} className="min-w-[130px] flex-1 rounded-lg bg-pink-600 px-4 py-3 text-center font-semibold text-white hover:bg-pink-700">डेमो प्रोफाइल पहा</Link>
            </div>
            {isLoggedIn && <p className="mt-2 text-xs text-gray-500">डेमो प्रोफाइलवर संदेश, कॉल आणि Like कृती उपलब्ध नाहीत.</p>}
          </>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {currentUserId && !isPrivate && !isOwnProfile && (
              <LikeButton userId={profile.id} initialLiked={likedIds.includes(Number(profile.id))} compact />
            )}
            {!isLoggedIn && !isPrivate && (
              <Link href="/login" aria-label="लॉगिन करून आवड दर्शवा" className="flex h-12 items-center gap-2 rounded-lg px-3 hover:bg-pink-50"><span className="text-3xl text-gray-400">♥</span><span>Like</span></Link>
            )}
            {!isOwnProfile && <Link href={messageHref} aria-label="संदेश" className="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-300 hover:bg-blue-50"><span className="text-2xl">💬</span></Link>}
            {!isOwnProfile && (needsContactApproval ? (
              <Link href={contactHref} aria-label="संपर्क विनंती आणि कॉल तपशील" className="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-300 hover:bg-green-50"><span className="text-2xl">📞</span></Link>
            ) : !isLoggedIn ? (
              <Link href="/login" aria-label="कॉलसाठी लॉगिन करा" className="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-300 hover:bg-green-50"><span className="text-2xl">📞</span></Link>
            ) : !isPremium ? (
              <Link href="/dashboard/premium" aria-label="कॉलसाठी Premium घ्या" className="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-300 hover:bg-green-50"><span className="text-2xl">📞</span></Link>
            ) : (
              <PhoneCallAction phone={phoneNumber} className="flex h-12 w-12 items-center justify-center rounded-lg border border-gray-300 text-2xl hover:bg-green-50" />
            ))}
            <Link href={profileHref} className="min-w-[130px] flex-1 rounded-lg bg-pink-600 px-4 py-3 text-center font-semibold text-white hover:bg-pink-700">प्रोफाइल पहा</Link>
          </div>
        )}
      </div>
    </article>
  );
}

export default function ProfileGrid({
  initialProfiles,
  demoProfiles,
  initialHasMore,
  databaseAvailable,
  filters,
  currentUserId,
  isLoggedIn,
  isPremium,
  likedIds,
}) {
  const router = useRouter();
  const [profiles, setProfiles] = useState(initialProfiles);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setProfiles(initialProfiles);
    setHasMore(initialHasMore);
    setPage(1);
    setError("");
  }, [initialProfiles, initialHasMore, databaseAvailable, filters.gender, filters.district]);

  const isDemoList = !databaseAvailable;
  const shownProfiles = isDemoList ? demoProfiles : profiles;

  async function loadMore() {
    if (loading || !hasMore) return;
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent("/")}`);
      return;
    }
    if (!isPremium) {
      router.push("/dashboard/premium");
      return;
    }
    setLoading(true);
    setError("");
    const nextPage = page + 1;
    const params = new URLSearchParams({ page: String(nextPage) });
    if (filters.gender) params.set("gender", filters.gender);
    if (filters.district) params.set("district", filters.district);

    try {
      const response = await fetch(`/api/profiles?${params.toString()}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "प्रोफाइल लोड करता आली नाही.");
      setProfiles((current) => {
        const knownIds = new Set(current.map((profile) => String(profile.id)));
        return [...current, ...result.data.filter((profile) => !knownIds.has(String(profile.id)))];
      });
      setPage(nextPage);
      setHasMore(Boolean(result.hasMore));
    } catch (loadError) {
      setError(loadError.message || "प्रोफाइल लोड करता आली नाही. पुन्हा प्रयत्न करा.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shownProfiles.map((profile) => (
          <ProfileCard
            key={profile.id}
            profile={profile}
            isDemo={isDemoList}
            currentUserId={currentUserId}
            isLoggedIn={isLoggedIn}
            isPremium={isPremium}
            likedIds={likedIds}
          />
        ))}
      </div>
      {!isDemoList && hasMore && (
        <div className="mt-9 text-center">
          <button type="button" onClick={loadMore} disabled={loading} className="rounded-lg bg-pink-600 px-7 py-3 font-semibold text-white hover:bg-pink-700 disabled:cursor-wait disabled:opacity-60">
            {loading ? "लोड होत आहे…" : !isLoggedIn ? "आणखी प्रोफाइलसाठी लॉगिन करा" : !isPremium ? "आणखी प्रोफाइलसाठी Premium घ्या" : "आणखी प्रोफाइल पहा"}
          </button>
          {error && <p role="status" className="mt-3 text-sm text-rose-700">{error}</p>}
        </div>
      )}
    </>
  );
}

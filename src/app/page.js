import ProfileFilters from "@/app/components/ProfileFilters";
import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { getProfiles, getLikedProfileIds } from "@/services/profile.service";
import LikeButton from "@/app/components/LikeButton";
import { getDemoProfiles } from "@/lib/demo-profiles";
import { getBlurredProfileImageUrl } from "@/lib/profile-image";
import { getProfileForLabel } from "@/lib/profile-for";

export default async function Home({ searchParams }) {
  const params = await searchParams;
  let profiles = [];

  try {
    const filters = {
      gender: params.gender || "",

      district: params.district || "",
    };

    profiles = await getProfiles(filters);
  } catch (error) {
    console.error("Profiles Error:", error);
  }

  const cookieStore = await cookies();

  const token = cookieStore.get("token")?.value;

  let currentUser = null;

  if (token) {
    try {
      currentUser = verifyToken(token);
    } catch (error) {
      console.error("Token Error:", error);

      currentUser = null;
    }
  }

  let isPremium = false;

  if (currentUser?.isDemo) {
    isPremium = true;
  } else if (currentUser) {
    try {
      const [rows] = await db.query("SELECT is_premium FROM users WHERE id = ?", [
        currentUser.id,
      ]);
      isPremium = rows[0]?.is_premium === 1;
    } catch (error) {
      console.error("Premium status lookup failed:", error);
    }
  }
  let likedIds = [];

  if (currentUser && !currentUser.isDemo) {
    try {
      likedIds = await getLikedProfileIds(currentUser.id);
    } catch (error) {
      console.error("Likes Error:", error);
    }
  }

  if (currentUser && !currentUser.isDemo && profiles.length) {
    try {
      const [blockedMembers] = await db.query(
        `SELECT blocked_id AS member_id FROM user_blocks WHERE blocker_id = ?
         UNION
         SELECT blocker_id AS member_id FROM user_blocks WHERE blocked_id = ?`,
        [currentUser.id, currentUser.id]
      );
      const hiddenIds = new Set(blockedMembers.map((row) => Number(row.member_id)));
      profiles = profiles.filter((profile) => !hiddenIds.has(Number(profile.id)));
    } catch (error) {
      console.error("Blocked profile filtering failed:", error.code || error.message);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100">
      {/* Hero Section */}

      <section
        className="relative h-[500px] md:h-[650px] bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/radha-krishna-hero.png')",
        }}
      >
        <div className="absolute inset-0 bg-black/20"></div>

        <div className="relative z-10 flex flex-col items-center justify-center h-full text-center px-4 text-white">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            राधाकृष्ण मराठा पाटील वधूवर सूचक मंडळ
          </h1>

          <p className="text-lg md:text-2xl max-w-3xl mb-8">
            आपल्या योग्य जीवनसाथीचा शोध आजच सुरू करा
          </p>

          {!currentUser && (
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/register"
                className="bg-pink-600 hover:bg-pink-700 px-8 py-3 rounded-lg font-semibold"
              >
                मोफत नोंदणी करा
              </Link>

              <Link
                href="/login"
                className="bg-white text-black hover:bg-gray-100 px-8 py-3 rounded-lg font-semibold"
              >
                लॉगिन करा
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="bg-white py-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <h3 className="text-xl font-bold text-pink-600">प्रोफाइल तयार करा</h3>
              <p className="text-gray-600 mt-2">तुमची माहिती आणि जोडीदाराविषयीच्या अपेक्षा नोंदवा.</p>
            </div>

            <div>
              <h3 className="text-xl font-bold text-pink-600">प्रोफाइल शोधा</h3>
              <p className="text-gray-600 mt-2">उपलब्ध प्रोफाइल जिल्हा आणि इतर माहितीनुसार पाहा.</p>
            </div>

            <div>
              <h3 className="text-xl font-bold text-pink-600">संपर्क साधा</h3>
              <p className="text-gray-600 mt-2">योग्य वाटणाऱ्या प्रोफाइलबद्दल मंडळाशी संपर्क करा.</p>
            </div>
          </div>
        </div>
      </section>
      {/* Profiles */}

      <section className="max-w-6xl mx-auto px-4 py-16">
        <ProfileFilters />
        <h3 className="text-3xl font-bold mb-3">
          {profiles.length > 0 ? "नवीन प्रोफाइल" : "उदाहरण प्रोफाइल"}
        </h3>
        {profiles.length === 0 && (
          <p className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            ही पाच प्रोफाइल फक्त डेमो दाखवण्यासाठी काल्पनिक नमुने आहेत. ती वास्तविक सदस्यांची प्रोफाइल नाहीत.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(profiles.length > 0 ? profiles : getDemoProfiles()).map((profile) => (
            <div
              key={profile.id}
              className="bg-white rounded-lg shadow overflow-hidden"
            >
              {profiles.length > 0 ? (
                profile.visibility === "private" ? (
                  <div className="flex h-72 items-center justify-center bg-gradient-to-br from-violet-100 to-pink-100 text-7xl text-violet-500" aria-label="खाजगी प्रोफाइल">🔒</div>
                ) :
                getBlurredProfileImageUrl(profile.image_url) ? (
                  <Image
                    src={getBlurredProfileImageUrl(profile.image_url)}
                    alt="Blurred profile photo"
                    width={640}
                    height={480}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="w-full h-72 object-cover object-top"
                  />
                ) : (
                  <div
                    className="flex h-72 items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100 text-7xl text-pink-500"
                    aria-label="Profile photo hidden for privacy"
                  >
                    🔒
                  </div>
                )
              ) : (
                <div className="flex h-72 items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100 text-7xl text-pink-500" aria-label="डेमो प्रोफाइल">
                  ♡
                </div>
              )}

              <div className="p-4">
                <h4 className="font-bold text-lg">{profile.full_name}</h4>
                {profile.profile_for && profile.profile_for !== "self" && (
                  <p className="text-sm font-medium text-pink-700">{getProfileForLabel(profile.profile_for)} प्रोफाइल</p>
                )}

                {profile.visibility === "private" ? (
                  <p className="mt-1 text-sm text-violet-700">खाजगी प्रोफाइल · माहिती पाहण्यासाठी विनंती पाठवा</p>
                ) : (
                  <>
                    <p>जन्मस्थान: {profile.birth_place || "माहिती उपलब्ध नाही"}</p>
                    <p>शिक्षण: {profile.education || "माहिती उपलब्ध नाही"}</p>
                    <p>व्यवसाय: {profile.occupation || "माहिती उपलब्ध नाही"}</p>
                  </>
                )}

                {profiles.length > 0 && <div className="flex gap-2 mt-4">
                  {currentUser && profile.visibility !== "private" ? (
                    currentUser.id !== profile.id && (
                      <LikeButton
                        userId={profile.id}
                        initialLiked={likedIds.includes(profile.id)}
                      />
                    )
                  ) : !currentUser ? (
                    <Link
                      href="/login"
                      className="w-14 h-12 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                    >
                      <span className="text-3xl text-gray-400">♥</span>
                    </Link>
                  ) : null}

                  <Link
                    href={!currentUser ? "/login" : `/profile/${profile.id}#contact`}
                    className="w-14 h-12 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-blue-50 transition"
                  >
                    <span className="text-2xl">💬</span>
                  </Link>

                  <Link
                    href={!currentUser ? "/login" : `/profile/${profile.id}#contact`}
                    className="w-14 h-12 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-green-50 transition"
                  >
                    <span className="text-2xl">📞</span>
                  </Link>

                  <Link
                    href={currentUser ? `/profile/${profile.id}` : "/login"}
                    className="flex-1 min-w-[130px] bg-pink-600 text-white py-2 rounded-lg text-center hover:bg-pink-700"
                  >
                    प्रोफाइल पहा
                  </Link>
                </div>}
                {profiles.length === 0 && (
                  <Link
                    href={`/profile/${profile.id}`}
                    className="mt-4 inline-block rounded bg-pink-600 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-700"
                  >
                    डेमो प्रोफाइल पहा
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <p className="font-semibold uppercase tracking-wide text-pink-600">प्रीमियम सदस्यत्व</p>
          <h2 className="mt-2 text-3xl font-bold">₹200 / 12 महिने</h2>
          <p className="mx-auto mt-3 max-w-2xl text-gray-600">
            प्रीमियम सदस्यांना उपलब्ध असलेल्या सदस्यांचे संपर्क तपशील, संदेश सुविधा आणि बायोडाटा प्रिंट/डाउनलोडची सुविधा मिळते. सुविधा प्रोफाइलमध्ये उपलब्ध माहिती आणि सदस्यत्वाच्या स्थितीनुसार असतात.
          </p>
          <p className="mt-3 text-sm text-gray-500">एकदाच भरायचे शुल्क; स्वयंचलित नूतनीकरण नाही. पेमेंटची पुष्टी झाल्यावर १२ महिन्यांचे सदस्यत्व लागू होते.</p>
          <Link href="/register" className="mt-6 inline-block rounded-lg bg-pink-600 px-7 py-3 font-semibold text-white hover:bg-pink-700">
            नोंदणी करून पुढे जा
          </Link>
        </div>
      </section>
    </main>
  );
}

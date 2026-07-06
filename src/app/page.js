import ProfileFilters from "@/app/components/ProfileFilters";
import Link from "next/link";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { getProfiles, getLikedProfileIds } from "@/services/profile.service";
import LikeButton from "@/app/components/LikeButton";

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

  if (currentUser) {
    const [rows] = await db.query("SELECT is_premium FROM users WHERE id = ?", [
      currentUser.id,
    ]);

    isPremium = rows[0]?.is_premium === 1;
  }
  let likedIds = [];

  if (currentUser) {
    try {
      likedIds = await getLikedProfileIds(currentUser.id);
    } catch (error) {
      console.error("Likes Error:", error);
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

      {/* Stats Section */}

      {/* Stats Section */}

      <section className="bg-white py-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <h3 className="text-4xl font-bold text-pink-600">10K+</h3>

              <p className="text-gray-600 mt-2">सत्यापित प्रोफाइल</p>
            </div>

            <div>
              <h3 className="text-4xl font-bold text-pink-600">5K+</h3>

              <p className="text-gray-600 mt-2">यशस्वी विवाह जुळणी</p>
            </div>

            <div>
              <h3 className="text-4xl font-bold text-pink-600">2K+</h3>

              <p className="text-gray-600 mt-2">आनंदी विवाह</p>
            </div>
          </div>
        </div>
      </section>
      {/* Profiles */}

      <section className="max-w-6xl mx-auto px-4 py-16">
        <ProfileFilters />
        <h3 className="text-3xl font-bold mb-8">नवीन प्रोफाइल</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className="bg-white rounded-lg shadow overflow-hidden"
            >
              <img
                src={
                  profile.image_url ||
                  "https://via.placeholder.com/500x500?text=No+Photo"
                }
                alt={profile.full_name}
                className="w-full h-72 object-cover object-top"
              />

              <div className="p-4">
                <h4 className="font-bold text-lg">{profile.full_name}</h4>

                <p>जन्मस्थान: {profile.birth_place || "माहिती उपलब्ध नाही"}</p>

                <p>शिक्षण: {profile.education || "माहिती उपलब्ध नाही"}</p>

                <p>व्यवसाय: {profile.occupation || "माहिती उपलब्ध नाही"}</p>

                <div className="flex gap-2 mt-4">
                  {currentUser ? (
                    currentUser.id !== profile.id && (
                      <LikeButton
                        userId={profile.id}
                        initialLiked={likedIds.includes(profile.id)}
                      />
                    )
                  ) : (
                    <Link
                      href="/login"
                      className="w-14 h-12 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                    >
                      <span className="text-3xl text-gray-400">♥</span>
                    </Link>
                  )}

                  <Link
                    href={
                      !currentUser
                        ? "/login"
                        : isPremium
                        ? `/dashboard/messages/${profile.id}`
                        : "/dashboard/premium"
                    }
                    className="w-14 h-12 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-blue-50 transition"
                  >
                    <span className="text-2xl">💬</span>
                  </Link>

                  <Link
                    href={
                      !currentUser
                        ? "/login"
                        : isPremium
                        ? `/call/${profile.id}`
                        : "/dashboard/premium"
                    }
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
                </div>
              </div>
            </div>
          ))}
        </div>

        {profiles.length === 0 && (
          <div className="text-center py-10 bg-white rounded-lg shadow">
            <h3 className="text-xl font-semibold">
              कोणतेही प्रोफाइल उपलब्ध नाही
            </h3>

            <p className="text-gray-500 mt-2">कृपया पुन्हा प्रयत्न करा.</p>
          </div>
        )}
      </section>
    </main>
  );
}

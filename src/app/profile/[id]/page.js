import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { getProfileById } from "@/services/profile.service";
import LikeButton from "@/app/components/LikeButton";
import MemberContactActions from "@/app/components/MemberContactActions";
import { getContactState } from "@/lib/contact-access";
import { getBlurredProfileImageUrl } from "@/lib/profile-image";
import { getProfileForLabel } from "@/lib/profile-for";
import { hasActivePremium } from "@/services/user.service";

function casteLabel(value) {
  return ({ "Maratha Patil": "मराठा पाटील", Deshmukh: "देशमुख" })[value] || value || "-";
}

export default async function ProfilePage({ params }) {
  const { id } = await params;

  const profile = await getProfileById(id);

  if (!profile) {
    return (
      <div className="p-10 text-center text-xl">
        Profile not found
      </div>
    );
  }

  const cookieStore = await cookies();

  const token =
    cookieStore.get("token")?.value;

  let currentUser = null;
  let isPremium = false;
  if (token) {
    try {
      currentUser = verifyToken(token);

      if (currentUser?.isDemo) {
        isPremium = true;
      } else {
        const [rows] =
          await db.query(
            `
            SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active
            FROM users
            WHERE id = ?
            `,
            [currentUser.id]
          );

        isPremium = hasActivePremium(rows[0]);
      }
    } catch {}
  }
  const isLoggedIn = Boolean(currentUser);
  const isProfileOwner = Boolean(currentUser && !currentUser.isDemo && Number(currentUser.id) === Number(profile.id));
  const isPrivateProfile = profile.visibility === "private" && !profile.isDemo;
  let contactState = { blocked: false, blockedByYou: false, blockedYou: false, requestStatus: null };
  if (currentUser && !currentUser.isDemo && !isProfileOwner) {
    try {
      contactState = await getContactState(currentUser.id, profile.id);
    } catch (error) {
      console.error("Profile privacy lookup failed:", error.code || error.message);
      contactState = { blocked: true, blockedByYou: false, blockedYou: true, requestStatus: null };
    }
  }
  const canViewPrivateProfile = !isPrivateProfile || isProfileOwner || (
    contactState.requestStatus === "accepted" && !contactState.blocked
  );
  const isProfileRestricted = contactState.blocked || (isPrivateProfile && !canViewPrivateProfile);

  return (
    <div className="max-w-7xl mx-auto p-6">

      <div className="bg-white rounded-3xl shadow-xl overflow-hidden">

        {profile.isDemo && (
          <div className="bg-amber-100 px-6 py-3 text-center text-sm font-semibold text-amber-900">
            डेमो प्रोफाइल — ही काल्पनिक माहिती आहे; वास्तविक सदस्य नाही.
          </div>
        )}

        {/* Header */}

        <div className="bg-gradient-to-r from-pink-600 to-pink-500 p-8 text-white">

          <div className="flex flex-col md:flex-row gap-8">

            <div>

              {isProfileRestricted ? (
                <div className="w-72 h-80 flex items-center justify-center rounded-2xl border-4 border-white bg-pink-100 text-7xl" aria-label="खाजगी प्रोफाइल">🔒</div>
              ) : isPremium && profile.image_url ? (
                <Image
                  src={profile.image_url}
                  alt={profile.user_full_name}
                  width={288}
                  height={320}
                  sizes="(max-width: 768px) 100vw, 288px"
                  className="w-72 h-80 object-cover rounded-2xl border-4 border-white shadow-xl"
                />
              ) : getBlurredProfileImageUrl(profile.image_url) ? (
                <Image
                  src={getBlurredProfileImageUrl(profile.image_url)}
                  alt="Blurred profile photo"
                  width={288}
                  height={320}
                  sizes="(max-width: 768px) 100vw, 288px"
                  className="w-72 h-80 object-cover rounded-2xl border-4 border-white shadow-xl"
                />
              ) : (
                <div className="w-72 h-80 flex items-center justify-center rounded-2xl border-4 border-white bg-pink-100 text-6xl">
                  🔒
                </div>
              )}

            </div>

            <div className="flex-1">

              <h1 className="text-5xl font-bold">

              {profile.user_full_name}

              </h1>

              <p className="mt-3 text-xl">

                Matrimony Profile

              </p>
              {profile.profile_for && profile.profile_for !== "self" && (
                <p className="mt-2 text-sm text-pink-100">
                  {getProfileForLabel(profile.profile_for)} प्रोफाइल
                </p>
              )}

              {isProfileRestricted ? (
                <p className="mt-6 inline-flex rounded-full bg-white/15 px-4 py-2 text-sm font-semibold">खाजगी प्रोफाइल · परवानगी आवश्यक</p>
              ) : <div className="grid md:grid-cols-2 gap-4 mt-8">

                <div className="bg-white/10 rounded-xl p-4">

                  <p className="text-pink-100">
                    जात
                  </p>

                  <h3 className="font-bold text-xl">
                    {casteLabel(profile.religion)}
                  </h3>

                </div>

                <div className="bg-white/10 rounded-xl p-4">

                  <p className="text-pink-100">
                    Height
                  </p>

                  <h3 className="font-bold text-xl">
                    {profile.height || "-"}
                  </h3>

                </div>

                <div className="bg-white/10 rounded-xl p-4">

                  <p className="text-pink-100">
                    Education
                  </p>

                  <h3 className="font-bold text-xl">
                    {profile.education || "-"}
                  </h3>

                </div>

                <div className="bg-white/10 rounded-xl p-4">

                  <p className="text-pink-100">
                    Occupation
                  </p>

                  <h3 className="font-bold text-xl">
                    {profile.occupation || "-"}
                  </h3>

                </div>

              </div>}

            </div>

          </div>

        </div>

        {/* Personal Information */}

        <div className="p-8">
        {isProfileRestricted ? (
          <section className="rounded-2xl border border-violet-200 bg-violet-50 p-8 text-center">
            <div className="text-5xl" aria-hidden="true">🔒</div>
            <h2 className="mt-4 text-2xl font-bold text-violet-950">{contactState.blocked ? "ही प्रोफाइल उपलब्ध नाही" : "ही प्रोफाइल खाजगी आहे"}</h2>
            <p className="mx-auto mt-2 max-w-xl leading-6 text-violet-900">
              {contactState.blocked ? "या प्रोफाइलशी संपर्क सध्या उपलब्ध नाही." : "पूर्ण माहिती आणि संपर्कासाठी सदस्याला संपर्क विनंती पाठवा. त्यांनी स्वीकारल्यानंतरच संदेश किंवा कॉल करता येईल."}
            </p>
          </section>
        ) : (
          <>

          <h2 className="text-3xl font-bold text-pink-600 mb-6">

            Personal Information

          </h2>

          <div className="grid md:grid-cols-2 gap-6">

            <div className="border rounded-xl p-5">

              <p className="text-gray-500">
                Full Name
              </p>

              <h3 className="font-semibold text-lg">
              {profile.user_full_name}
              </h3>

            </div>

            <div className="border rounded-xl p-5">

              <p className="text-gray-500">
                Gender
              </p>

              <h3 className="font-semibold text-lg">
                {profile.gender || "-"}
              </h3>

            </div>

            <div className="border rounded-xl p-5">

              <p className="text-gray-500">
                Birth Date
              </p>

              <h3 className="font-semibold text-lg">
              {
  profile.birth_date
    ? new Date(profile.birth_date).toLocaleDateString("en-GB")
    : "-"
}
              </h3>

            </div>

            <div className="border rounded-xl p-5">

              <p className="text-gray-500">
                Birth Place
              </p>

              <h3 className="font-semibold text-lg">
                {profile.birth_place || "-"}
              </h3>

            </div>

            <div className="border rounded-xl p-5">

              <p className="text-gray-500">
                Mother Tongue
              </p>

              <h3 className="font-semibold text-lg">
                {profile.mother_tongue || "-"}
              </h3>

            </div>

            <div className="border rounded-xl p-5">

              <p className="text-gray-500">
                Annual Income
              </p>

              <h3 className="font-semibold text-lg">
                {profile.annual_income || "-"}
              </h3>

            </div>

          </div>

                    {/* Family Information */}

                    <div className="mt-12">

<h2 className="text-3xl font-bold text-pink-600 mb-6">
  Family Information
</h2>

<div className="grid md:grid-cols-2 gap-6">

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Father Name</p>
    <h3 className="font-semibold text-lg">
      {profile.father_name || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Father Occupation</p>
    <h3 className="font-semibold text-lg">
      {profile.father_occupation || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Mother Name</p>
    <h3 className="font-semibold text-lg">
      {profile.mother_name || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Brothers</p>
    <h3 className="font-semibold text-lg whitespace-pre-line">
      {profile.brothers || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Sisters</p>
    <h3 className="font-semibold text-lg whitespace-pre-line">
      {profile.sisters || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Maternal Uncle</p>
    <h3 className="font-semibold text-lg whitespace-pre-line">
      {profile.maternal_uncle || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Kaka</p>
    <h3 className="font-semibold text-lg whitespace-pre-line">
      {profile.kaka_name || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Mother Side</p>
    <h3 className="font-semibold text-lg whitespace-pre-line">
      {profile.mothe_baba || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Mavshi</p>
    <h3 className="font-semibold text-lg whitespace-pre-line">
      {profile.mavshi || "-"}
    </h3>
  </div>

  <div className="border rounded-xl p-5">
    <p className="text-gray-500">Aatemama</p>
    <h3 className="font-semibold text-lg whitespace-pre-line">
      {profile.aatemama || "-"}
    </h3>
  </div>

</div>

</div>

{/* About Me */}

<div className="mt-12">

<h2 className="text-3xl font-bold text-pink-600 mb-6">
  About Me
</h2>

<div className="bg-gray-50 rounded-2xl border p-6">

  <p className="leading-8 text-gray-700 whitespace-pre-line">
    {profile.about_me || "No description available."}
  </p>

</div>

</div>

{/* Partner Preference */}

<div className="mt-12">

<h2 className="text-3xl font-bold text-pink-600 mb-6">
  Partner Preference
</h2>

<div className="bg-pink-50 border border-pink-100 rounded-2xl p-6">

  <p className="leading-8 whitespace-pre-line">
    {profile.partner_preference ||
      "Not provided."}
  </p>

</div>

</div>

          {/* Contact Information */}

          <div className="mt-12">

            <h2 className="text-3xl font-bold text-pink-600 mb-6">
              Contact Information
            </h2>

            {isPremium ? (

              <div className="grid md:grid-cols-2 gap-6">

                <div className="border rounded-xl p-5">
                  <p className="text-gray-500">
                    Mobile Number
                  </p>

                  <h3 className="font-semibold text-lg">
                    {profile.mobile || "-"}
                  </h3>
                </div>

                <div className="border rounded-xl p-5">
                  <p className="text-gray-500">
                    Email Address
                  </p>

                  <h3 className="font-semibold text-lg">
                    {profile.email || "-"}
                  </h3>
                </div>

                <div className="md:col-span-2 border rounded-xl p-5">
                  <p className="text-gray-500">
                    Address
                  </p>

                  <h3 className="font-semibold text-lg whitespace-pre-line">
                    {profile.address || "-"}
                  </h3>
                </div>

              </div>

            ) : (

              <div className="bg-gradient-to-r from-pink-50 to-purple-50 border-2 border-dashed border-pink-300 rounded-2xl p-10 text-center">

                <div className="text-7xl mb-5">
                  🔒
                </div>

                <h3 className="text-3xl font-bold text-pink-600">
                  Premium Members Only
                </h3>

                <p className="mt-4 text-gray-600 max-w-xl mx-auto">
                  Contact Number, WhatsApp, Email Address and
                  Complete Address are visible only to Premium Members.
                </p>

                <Link
                  href="/dashboard/premium"
                  className="inline-block mt-8 bg-pink-600 hover:bg-pink-700 text-white px-10 py-4 rounded-xl font-semibold text-lg"
                >
                  Upgrade to Premium
                </Link>

              </div>

            )}

          </div>

          </>
        )}

          {/* Action Buttons */}

          <div id="contact" className="mt-12 flex flex-wrap items-center justify-center gap-4">

            {isLoggedIn && !profile.isDemo && (!isPrivateProfile || canViewPrivateProfile) && !contactState.blocked && !isProfileOwner && (
              <LikeButton userId={profile.id} />
            )}

            {!profile.isDemo && <MemberContactActions
              targetId={profile.id}
              visibility={isPrivateProfile ? "private" : "public"}
              loggedIn={isLoggedIn}
              isOwner={isProfileOwner}
              isPremium={isPremium}
              phone={isPremium && canViewPrivateProfile && !contactState.blocked ? profile.mobile : ""}
              initialState={contactState}
            />}

            {!profile.isDemo && isLoggedIn && isPremium && canViewPrivateProfile && !contactState.blocked && <Link
  href={
    !isLoggedIn
      ? "/login"
      : isPremium
      ? `/profile/${profile.id}/biodata`
      : "/dashboard/premium"
  }
  className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-xl"
>
  📄 Download Biodata
</Link>}

          </div>

        </div>

      </div>

    </div>
  );
}

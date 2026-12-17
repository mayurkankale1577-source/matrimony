import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { getProfileById } from "@/services/profile.service";
import MemberContactActions from "@/app/components/MemberContactActions";
import { getContactState } from "@/lib/contact-access";
import { getBlurredProfileImageUrl, getPremiumProfileImageUrl } from "@/lib/profile-image";
import { hasActivePremium } from "@/services/user.service";
import { normalizeCustomProfileFields } from "@/lib/custom-profile-fields";

function casteLabel(value) {
  return ({ "Maratha Patil": "मराठा पाटील", Deshmukh: "देशमुख" })[value] || value || "-";
}

function genderLabel(value) {
  return ({ male: "पुरुष", female: "स्त्री" })[String(value || "").toLowerCase()] || value || "-";
}

export default async function ProfilePage({ params }) {
  const { id } = await params;

  const profile = await getProfileById(id);

  if (!profile) {
    return (
      <div className="p-10 text-center text-xl">
        प्रोफाइल सापडली नाही
      </div>
    );
  }

  const customFields = normalizeCustomProfileFields(profile.custom_fields);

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

      <div className="bg-gradient-to-br from-rose-800 via-fuchsia-800 to-rose-900 p-8 text-white">

          <div className="flex flex-col md:flex-row gap-8">

            <div>

              {isProfileRestricted ? (
                <div className="w-72 h-80 flex items-center justify-center rounded-2xl border-4 border-white bg-rose-100 text-7xl" aria-label="खाजगी प्रोफाइल">🔒</div>
              ) : isPremium && profile.image_url ? (
                <Image
                  src={getPremiumProfileImageUrl(profile.image_url)}
                  alt={profile.user_full_name}
                  width={288}
                  height={320}
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 288px"
                  className="w-72 h-80 object-cover rounded-2xl border-4 border-white shadow-xl"
                />
              ) : getBlurredProfileImageUrl(profile.image_url) ? (
                <Image
                  src={getBlurredProfileImageUrl(profile.image_url)}
                  alt="अस्पष्ट प्रोफाइल फोटो"
                  width={288}
                  height={320}
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 288px"
                  className="w-72 h-80 object-cover rounded-2xl border-4 border-white shadow-xl"
                />
              ) : (
                <div className="w-72 h-80 flex items-center justify-center rounded-2xl border-4 border-white bg-rose-100 text-6xl">
                  🔒
                </div>
              )}

            </div>

            <div className="flex-1">

              <h1 className="text-5xl font-bold">

              {profile.user_full_name}

              </h1>

              <p className="mt-3 text-xl">

                विवाह प्रोफाइल

              </p>

              {isProfileRestricted ? (
                <p className="mt-6 inline-flex rounded-full bg-white/15 px-4 py-2 text-sm font-semibold">खाजगी प्रोफाइल · परवानगी आवश्यक</p>
              ) : <div className="grid md:grid-cols-2 gap-4 mt-8">

                <div className="rounded-xl border border-white/20 bg-white/15 p-4">

                  <p className="text-sm font-semibold text-white">
                    जात
                  </p>

                  <h3 className="text-lg md:text-xl font-semibold">
                    {casteLabel(profile.religion)}
                  </h3>

                </div>

                <div className="rounded-xl border border-white/20 bg-white/15 p-4">

                  <p className="text-sm font-semibold text-white">
                    उंची
                  </p>

                  <h3 className="text-lg md:text-xl font-semibold">
                    {profile.height || "-"}
                  </h3>

                </div>

                <div className="rounded-xl border border-white/20 bg-white/15 p-4">

                  <p className="text-sm font-semibold text-white">
                    शिक्षण
                  </p>

                  <h3 className="text-lg md:text-xl font-semibold">
                    {profile.education || "-"}
                  </h3>

                </div>

                <div className="rounded-xl border border-white/20 bg-white/15 p-4">

                  <p className="text-sm font-semibold text-white">
                    व्यवसाय
                  </p>

                  <h3 className="text-lg md:text-xl font-semibold">
                    {profile.occupation || "-"}
                  </h3>

                </div>

              </div>}

            </div>

          </div>

        </div>

        {/* Personal Information */}

        <div className="p-4 md:p-8">
        {isProfileRestricted ? (
          <section className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
            <div className="text-5xl" aria-hidden="true">🔒</div>
            <h2 className="mt-4 text-2xl font-bold text-rose-950">{contactState.blocked ? "ही प्रोफाइल उपलब्ध नाही" : "ही प्रोफाइल खाजगी आहे"}</h2>
            <p className="mx-auto mt-2 max-w-xl leading-6 text-rose-900">
              {contactState.blocked ? "या प्रोफाइलशी संपर्क सध्या उपलब्ध नाही." : "पूर्ण माहिती आणि संपर्कासाठी सदस्याला संपर्क विनंती पाठवा. त्यांनी स्वीकारल्यानंतरच संदेश किंवा कॉल करता येईल."}
            </p>
          </section>
        ) : (
          <>

          <h2 className="text-2xl md:text-3xl font-bold text-rose-700 mb-5 md:mb-6">

            वैयक्तिक माहिती

          </h2>

          <div className="grid md:grid-cols-2 gap-4 md:gap-6">

            <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">

              <p className="mb-1 text-sm font-semibold text-gray-700">
                पूर्ण नाव
              </p>

              <h3 className="text-base md:text-lg font-medium text-gray-900">
              {profile.user_full_name}
              </h3>

            </div>

            <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">

              <p className="mb-1 text-sm font-semibold text-gray-700">
                लिंग
              </p>

              <h3 className="text-base md:text-lg font-medium text-gray-900">
                {genderLabel(profile.gender)}
              </h3>

            </div>

            <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">

              <p className="mb-1 text-sm font-semibold text-gray-700">
                जन्मतारीख
              </p>

              <h3 className="text-base md:text-lg font-medium text-gray-900">
              {
  profile.birth_date
    ? new Date(profile.birth_date).toLocaleDateString("en-GB")
    : "-"
}
              </h3>

            </div>

            <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">

              <p className="mb-1 text-sm font-semibold text-gray-700">
                जन्म ठिकाण
              </p>

              <h3 className="text-base md:text-lg font-medium text-gray-900">
                {profile.birth_place || "-"}
              </h3>

            </div>

            <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">

              <p className="mb-1 text-sm font-semibold text-gray-700">
                कुलदैवत
              </p>

              <h3 className="text-base md:text-lg font-medium text-gray-900">
                {profile.mother_tongue || "-"}
              </h3>

            </div>

            <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">

              <p className="mb-1 text-sm font-semibold text-gray-700">
                वार्षिक उत्पन्न
              </p>

              <h3 className="text-base md:text-lg font-medium text-gray-900">
                {profile.annual_income || "-"}
              </h3>

            </div>

          </div>

          {customFields.personal.length > 0 && (
            <div className="mt-6 grid md:grid-cols-2 gap-4 md:gap-6">
              {customFields.personal.map((field, index) => (
                <div key={`personal-${index}`} className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
                  <p className="mb-1 text-sm font-semibold text-gray-700">{field.label}</p>
                  <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">{field.value}</h3>
                </div>
              ))}
            </div>
          )}

                    {/* Family Information */}

                    <div className="mt-12">

<h2 className="text-2xl md:text-3xl font-bold text-rose-700 mb-5 md:mb-6">
  कौटुंबिक माहिती
</h2>

<div className="grid md:grid-cols-2 gap-4 md:gap-6">

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">वडिलांचे नाव</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900">
      {profile.father_name || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">वडिलांचा व्यवसाय</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900">
      {profile.father_occupation || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">आईचे नाव</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900">
      {profile.mother_name || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">भाऊ</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">
      {profile.brothers || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">बहिणी</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">
      {profile.sisters || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">मामा</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">
      {profile.maternal_uncle || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">काका</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">
      {profile.kaka_name || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">मोठे बाबा</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">
      {profile.mothe_baba || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">मावशी</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">
      {profile.mavshi || "-"}
    </h3>
  </div>

  <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
    <p className="mb-1 text-sm font-semibold text-gray-700">आतेमामा</p>
    <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">
      {profile.aatemama || "-"}
    </h3>
  </div>

</div>

</div>

{customFields.family.length > 0 && (
  <div className="mt-6 grid md:grid-cols-2 gap-4 md:gap-6">
    {customFields.family.map((field, index) => (
      <div key={`family-${index}`} className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
        <p className="mb-1 text-sm font-semibold text-gray-700">{field.label}</p>
        <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">{field.value}</h3>
      </div>
    ))}
  </div>
)}

{/* About Me */}

<div className="mt-8 md:mt-12">

<h2 className="text-xl md:text-3xl font-bold text-rose-700 mb-4 md:mb-6">
  माझ्याबद्दल
</h2>

<div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-4 md:p-6 shadow-sm">

  <p className="leading-7 md:leading-8 text-gray-700 whitespace-pre-line">
    {profile.about_me || "माहिती उपलब्ध नाही"}
  </p>

</div>

</div>

{/* Partner Preference */}

<div className="mt-8 md:mt-12">

<h2 className="text-xl md:text-3xl font-bold text-rose-700 mb-4 md:mb-6">
  जोडीदाराविषयी अपेक्षा
</h2>

<div className="rounded-2xl border border-fuchsia-100 bg-gradient-to-br from-fuchsia-50 to-rose-50 p-4 md:p-6 shadow-sm">

  <p className="leading-7 md:leading-8 whitespace-pre-line">
    {profile.partner_preference ||
      "माहिती उपलब्ध नाही"}
  </p>

</div>

</div>

          {/* Contact Information */}

          <div className="mt-8 md:mt-12">

            <h2 className="text-xl md:text-3xl font-bold text-rose-700 mb-4 md:mb-6">
              संपर्क माहिती
            </h2>

            {isPremium ? (

              <div className="grid md:grid-cols-2 gap-4 md:gap-6">

                <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
                  <p className="mb-1 text-sm font-semibold text-gray-700">
                    मोबाईल क्रमांक
                  </p>

                  <h3 className="text-base md:text-lg font-medium text-gray-900">
                    {profile.mobile || "-"}
                  </h3>
                </div>

                <div className="border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
                  <p className="mb-1 text-sm font-semibold text-gray-700">
                    ई-मेल
                  </p>

                  <h3 className="text-base md:text-lg font-medium text-gray-900">
                    {profile.email || "-"}
                  </h3>
                </div>

                <div className="md:col-span-2 border border-rose-100 bg-gradient-to-br from-white to-rose-50 rounded-lg p-4 md:p-5 shadow-sm">
                  <p className="mb-1 text-sm font-semibold text-gray-700">
                    पत्ता
                  </p>

                  <h3 className="text-base md:text-lg font-medium text-gray-900 whitespace-pre-line">
                    {profile.address || "-"}
                  </h3>
                </div>

              </div>

            ) : (

              <div className="bg-gradient-to-br from-rose-50 via-white to-fuchsia-50 border-2 border-dashed border-rose-300 rounded-2xl p-10 text-center">

                <div className="text-7xl mb-5">
                  🔒
                </div>

                <h3 className="text-3xl font-bold text-rose-700">
                  फक्त Premium सदस्यांसाठी
                </h3>

                <p className="mt-4 text-gray-600 max-w-xl mx-auto">
                  मोबाईल क्रमांक, WhatsApp, ई-मेल आणि संपूर्ण पत्ता Premium सदस्यांनाच दिसतो.
                </p>

                <Link
                  href="/dashboard/premium"
                  className="inline-block mt-8 bg-gradient-to-r from-fuchsia-600 to-rose-700 hover:from-fuchsia-700 hover:to-rose-800 text-white px-10 py-4 rounded-xl text-base md:text-lg font-medium text-gray-900 shadow-md"
                >
                  Premium सदस्यत्व घ्या
                </Link>

              </div>

            )}

          </div>

          </>
        )}

          {/* Action Buttons */}

          <div id="contact" className="mt-8 flex flex-col items-stretch gap-3 sm:mt-12 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-4">
            {!profile.isDemo && <MemberContactActions
              targetId={profile.id}
              showLike={isLoggedIn && (!isPrivateProfile || canViewPrivateProfile) && !contactState.blocked && !isProfileOwner}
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
  className="w-full rounded-xl bg-purple-600 px-6 py-3 text-center text-white hover:bg-purple-700 sm:w-auto sm:px-8"
>
  📄 बायोडाटा डाउनलोड करा
</Link>}

          </div>

        </div>

      </div>

    </div>
  );
}

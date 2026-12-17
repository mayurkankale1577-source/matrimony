import ProfileFilters from "@/app/components/ProfileFilters";
import Link from "next/link";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { getProfilesPage, getLikedProfileIds, attachAccessibleProfilePhones } from "@/services/profile.service";
import ProfileGrid from "@/app/components/ProfileGrid";
import { getDemoProfiles } from "@/lib/demo-profiles";
import { getProfileThumbnailUrl } from "@/lib/profile-image";
import { hasActivePremium } from "@/services/user.service";

export default async function Home({ searchParams }) {
  const params = await searchParams;
  let profiles = [];
  let hasMoreProfiles = false;
  let databaseAvailable = false;
  let profilesLoadError = false;
  let profilesLoadErrorDetail = "";
  const filters = {
    gender: params.gender || "",
    district: params.district || "",
  };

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

  try {
    const firstPage = await getProfilesPage(filters, {
      page: 1,
      pageSize: 9,
      excludeUserId: currentUser && !currentUser.isDemo ? Number(currentUser.id) : null,
    });
    profiles = firstPage.profiles;
    hasMoreProfiles = firstPage.hasMore;
    databaseAvailable = firstPage.databaseAvailable;
  } catch (error) {
    console.error("Profiles Error:", error.code || error.message);
    databaseAvailable = true;
    profilesLoadError = true;
    if (process.env.NODE_ENV === "development") {
      profilesLoadErrorDetail = `${error.code || "DATABASE_ERROR"}: ${error.message}`;
    }
  }

  let isPremium = false;

  if (currentUser && !currentUser.isDemo) {
    try {
      const [rows] = await db.query("SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ?", [
        currentUser.id,
      ]);
      isPremium = hasActivePremium(rows[0]);
    } catch (error) {
      console.error("Premium status lookup failed:", error);
    }
  }

  if (currentUser && !currentUser.isDemo && isPremium) {
    profiles = await attachAccessibleProfilePhones(profiles, Number(currentUser.id), isPremium);
  }

  // Only send original photo URLs to a signed-in Premium member. Public and
  // free-member home pages receive Cloudinary's permanently blurred variant.
  profiles = profiles.map((profile) => ({
    ...profile,
    image_url: profile.visibility === "private"
      ? ""
      : isPremium
        ? getProfileThumbnailUrl(profile.image_url)
        : getProfileThumbnailUrl(profile.image_url, { blurred: true }),
  }));
  let likedIds = [];

  if (currentUser && !currentUser.isDemo) {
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

      <section className="max-w-6xl mx-auto px-4 pt-4 pb-16 md:py-16">
        <ProfileFilters />
        <h3 className="text-3xl font-bold mb-3">
          {profiles.length > 0 ? "नवीन प्रोफाइल" : databaseAvailable ? "नवीन प्रोफाइल" : "उदाहरण प्रोफाइल"}
        </h3>
        {!databaseAvailable && (
          <p className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            ही पाच प्रोफाइल फक्त डेमो दाखवण्यासाठी काल्पनिक नमुने आहेत. ती वास्तविक सदस्यांची प्रोफाइल नाहीत.
          </p>
        )}
        {databaseAvailable && profiles.length === 0 && (
          <p className={`mb-8 rounded-lg p-4 text-sm ${profilesLoadError ? "border border-rose-300 bg-rose-50 text-rose-900" : "border border-slate-200 bg-white text-slate-700"}`}>
            {profilesLoadError
              ? `प्रोफाइल लोड करता आली नाही. ${profilesLoadErrorDetail || "Database schema आणि server logs तपासा."}`
              : filters.gender || filters.district
                ? "या शोधासाठी प्रोफाइल सापडल्या नाहीत."
                : "अजून कोणत्याही सदस्याने प्रोफाइल तयार केलेली नाही."}
          </p>
        )}

        <ProfileGrid
          initialProfiles={profiles}
          demoProfiles={getDemoProfiles()}
          initialHasMore={hasMoreProfiles}
          databaseAvailable={databaseAvailable}
          filters={filters}
          currentUserId={currentUser?.isDemo ? null : currentUser?.id || null}
          isLoggedIn={Boolean(currentUser)}
          isPremium={isPremium}
          likedIds={likedIds.map(Number)}
        />
      </section>

      <section className="bg-slate-50 py-12">
        <div className="mx-auto max-w-6xl px-4">
          <div className="max-w-3xl">
            <p className="font-semibold text-pink-600">तुमची गोपनीयता, तुमच्या हातात</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">सुरक्षित आणि स्पष्ट अनुभव</h2>
            <p className="mt-3 leading-7 text-slate-600">
              प्रोफाइलमध्ये कोणती माहिती द्यायची आणि ती कोणाला दिसावी हे तुम्ही ठरवू शकता. सदस्यांनी दिलेली माहिती निर्णय घेण्यापूर्वी स्वतः पडताळा.
            </p>
          </div>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">🔒 सार्वजनिक किंवा खाजगी</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">प्रोफाइलची visibility सेटिंग तुम्ही बदलू शकता. खाजगी प्रोफाइलची पूर्ण माहिती संपर्क विनंती मंजूर झाल्यावरच उपलब्ध होते.</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">🤝 संपर्क विनंती तुमच्या नियंत्रणात</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">खाजगी प्रोफाइलसाठी आलेली विनंती स्वीकारायची किंवा नाकारायची हे प्रोफाइलधारक ठरवतो.</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">🚫 सदस्याला ब्लॉक करा</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">अवांछित संपर्क टाळण्यासाठी सदस्याच्या प्रोफाइलवरून त्याला ब्लॉक करता येते.</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-bold text-slate-900">🗑️ खाते हटवण्याचा पर्याय</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">Dashboard मधील Delete Account पर्यायातून पासवर्डची पुष्टी करून खाते आणि संबंधित माहिती हटवण्याची विनंती करता येते.</p>
            </article>
          </div>
          <p className="mt-4 text-sm text-slate-600">
            माहिती कशी वापरली जाते हे <Link href="/privacy-policy" className="font-semibold text-pink-700 underline">गोपनीयता धोरणात</Link> वाचा. मदतीसाठी <Link href="/contact-us" className="font-semibold text-pink-700 underline">आमच्याशी संपर्क करा</Link>.
          </p>
        </div>
      </section>

      <section className="border-y border-pink-100 bg-gradient-to-br from-pink-50 via-white to-violet-50 py-12">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="font-semibold uppercase tracking-wide text-pink-600">प्रीमियम सदस्यत्व</p>
            <h2 className="mt-2 text-3xl font-bold text-gray-900">₹200 <span className="text-xl font-medium text-gray-600">/ 12 महिने</span></h2>
            <p className="mt-3 leading-7 text-gray-600">
              नोंदणी आणि प्रोफाइल तयार करणे मोफत आहे. नोंदणीनंतर संपर्क आणि इतर Premium सुविधा घ्यायच्या असल्यासच हे सदस्यत्व घ्या.
            </p>
            <div className="mt-4 rounded-xl border border-pink-100 bg-white/80 p-4 text-sm leading-6 text-gray-700">
              <p><strong>नोंदणी:</strong> खाते तयार करण्यासाठी कोणतेही पेमेंट नाही.</p>
              <p><strong>Premium शुल्क:</strong> सुविधा घ्यायच्या ठरवल्यावर एकदाच ₹200.</p>
              <p><strong>कालावधी:</strong> पेमेंटची पुष्टी झाल्यावर १२ महिने; आपोआप नूतनीकरण होत नाही.</p>
              <p><strong>पेमेंट:</strong> नोंदणीनंतर सदस्यत्व पृष्ठावर दिलेल्या पद्धतीने.</p>
            </div>
            {isPremium ? (
              <p className="mt-5 inline-flex rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-3 font-semibold text-emerald-800">
                ✓ Premium सदस्यत्व सक्रिय
              </p>
            ) : (
              <Link
                href={currentUser ? "/dashboard/premium" : "/register"}
                className="mt-5 inline-flex rounded-lg bg-pink-600 px-7 py-3 font-semibold text-white hover:bg-pink-700"
              >
                {currentUser ? "सदस्यत्व तपशील पहा" : "मोफत नोंदणी करा"}
              </Link>
            )}
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900">प्रीमियममध्ये मिळणाऱ्या सुविधा</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                <p className="font-semibold text-gray-900">📞 उपलब्ध संपर्क तपशील</p>
                <p className="mt-1 text-sm leading-6 text-gray-600">प्रोफाइलमध्ये दिलेला फोन/संपर्क तपशील पाहता येईल.</p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                <p className="font-semibold text-gray-900">💬 संदेश सुविधा</p>
                <p className="mt-1 text-sm leading-6 text-gray-600">संपर्कासाठी परवानगी असलेल्या सदस्यांशी संदेश पाठवता येतील.</p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                <p className="font-semibold text-gray-900">📄 इतर सदस्यांचा बायोडाटा</p>
                <p className="mt-1 text-sm leading-6 text-gray-600">पात्र उपलब्ध प्रोफाइलचा बायोडाटा पाहून प्रिंट किंवा PDF डाउनलोड करता येईल.</p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                <p className="font-semibold text-gray-900">🔒 खाजगी प्रोफाइलचा आदर</p>
                <p className="mt-1 text-sm leading-6 text-gray-600">खाजगी प्रोफाइलसाठी आधी संपर्क विनंती स्वीकारली जाणे आवश्यक आहे.</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="font-semibold text-emerald-900">✨ स्वतःचा वधूवर परिचय मोफत तयार करा</p>
              <p className="mt-1 text-sm leading-6 text-emerald-800">नोंदणी करून My Profile मध्ये माहिती भरा. खाते आणि स्वतःची प्रोफाइल तयार करण्यासाठी शुल्क नाही; Premium हे इतर सदस्यांशी संपर्क व उपलब्ध Premium सुविधांसाठी आहे.</p>
              <Link
                href={currentUser ? "/dashboard/profile" : "/register"}
                className="mt-3 inline-flex rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                {currentUser ? "माझी प्रोफाइल भरा" : "मोफत नोंदणी करा"}
              </Link>
            </div>
            <p className="mt-4 text-xs leading-5 text-gray-500">
              सुविधा प्रोफाइलमध्ये दिलेली माहिती, सदस्यत्वाची स्थिती आणि प्रोफाइलच्या privacy सेटिंगनुसार उपलब्ध असतात. सदस्यांनी दिलेली माहिती संपर्क किंवा निर्णयापूर्वी स्वतंत्रपणे पडताळा; विवाह जुळण्याची हमी दिली जात नाही. <Link href="/terms" className="font-medium text-pink-700 underline">अटी</Link> · <Link href="/refund-policy" className="font-medium text-pink-700 underline">Refund policy</Link>
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-12">
        <div className="mx-auto max-w-4xl px-4">
          <p className="text-center font-semibold text-pink-600">सामान्य प्रश्न</p>
          <h2 className="mt-2 text-center text-3xl font-bold text-slate-900">नोंदणी आणि सदस्यत्वाबद्दल</h2>
          <div className="mt-7 space-y-3">
            <details className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <summary className="cursor-pointer list-none pr-8 font-semibold text-slate-900 marker:content-none">
                नोंदणी आणि स्वतःचा बायोडाटा तयार करण्यासाठी पैसे लागतात का?
                <span className="float-right text-pink-600 group-open:rotate-45" aria-hidden="true">＋</span>
              </summary>
              <p className="mt-3 leading-7 text-slate-600">नाही. खाते तयार करणे आणि स्वतःची प्रोफाइल किंवा बायोडाटा भरणे मोफत आहे.</p>
            </details>
            <details className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <summary className="cursor-pointer list-none pr-8 font-semibold text-slate-900 marker:content-none">
                Premium कधी घ्यावे आणि त्याची किंमत किती आहे?
                <span className="float-right text-pink-600 group-open:rotate-45" aria-hidden="true">＋</span>
              </summary>
              <p className="mt-3 leading-7 text-slate-600">इतर सदस्यांशी संपर्क आणि दाखवलेल्या Premium सुविधांची गरज असेल तेव्हाच घ्या. सध्या सदस्यत्व ₹200 / 12 महिने आहे; पेमेंटपूर्वी सदस्यत्व पृष्ठावरील तपशील तपासा. आपोआप नूतनीकरण होत नाही.</p>
            </details>
            <details className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <summary className="cursor-pointer list-none pr-8 font-semibold text-slate-900 marker:content-none">
                खाजगी प्रोफाइलला संपर्क कसा करायचा?
                <span className="float-right text-pink-600 group-open:rotate-45" aria-hidden="true">＋</span>
              </summary>
              <p className="mt-3 leading-7 text-slate-600">संपर्क विनंती पाठवा. प्रोफाइलधारकाने ती स्वीकारल्यानंतरच पात्र सदस्य संदेश किंवा कॉल करू शकतात.</p>
            </details>
            <details className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <summary className="cursor-pointer list-none pr-8 font-semibold text-slate-900 marker:content-none">
                प्रोफाइलची माहिती किंवा फोटो पूर्णपणे पडताळलेले असतात का?
                <span className="float-right text-pink-600 group-open:rotate-45" aria-hidden="true">＋</span>
              </summary>
              <p className="mt-3 leading-7 text-slate-600">प्रोफाइलमधील माहिती सदस्यांनी दिलेली असते; प्रत्येक तपशीलाची स्वतंत्र पडताळणी झाल्याचा दावा आम्ही करत नाही. संपर्क किंवा निर्णय घेण्यापूर्वी माहिती स्वतः तपासा.</p>
            </details>
            <details className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <summary className="cursor-pointer list-none pr-8 font-semibold text-slate-900 marker:content-none">
                मला खाते बंद करायचे असल्यास काय करावे?
                <span className="float-right text-pink-600 group-open:rotate-45" aria-hidden="true">＋</span>
              </summary>
              <p className="mt-3 leading-7 text-slate-600">लॉगिन करून Dashboard → Delete Account येथे जा. पासवर्ड आणि पुष्टी दिल्यानंतर खाते व संबंधित माहिती हटवली जाते. कायद्याने आवश्यक असलेले काही रेकॉर्ड ठेवावे लागू शकतात.</p>
            </details>
          </div>
        </div>
      </section>



    </main>
  );
}

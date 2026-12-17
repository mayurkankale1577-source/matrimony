"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PROFILE_FOR_OPTIONS } from "@/lib/profile-for";
import { normalizeCustomProfileFields } from "@/lib/custom-profile-fields";
import { MAHARASHTRA_DISTRICTS, getCanonicalDistrict } from "@/lib/maharashtra-districts";
import { compressProfilePhoto } from "@/lib/compress-profile-photo";
import { getPremiumProfileImageUrl } from "@/lib/profile-image";

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [isPremium, setIsPremium] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    gender: "",
    
    birth_date: "",
    birth_place: "",
    district:"",
    religion: "",
    profile_for: "self",
    visibility: "public",
    education: "",
    occupation: "",
    about_me: "",
    height: "",
    
    mother_tongue: "",
    
    annual_income: "",
    partner_preference: "",
    image_url: "",
    father_name: "",
    mothe_baba: "",
    kaka_name: "",
    mavshi: "",
    aatemama: "",
    father_occupation: "",
    mother_name: "",
    sisters: "",
    brothers: "",
    maternal_uncle: "",
    relatives: "",
    address: "",
    mobile: "",
    whatsapp: "",
    email: "",
    custom_fields: { personal: [], family: [] },
  });

  const [photo, setPhoto] = useState(null);
  const [photoOriginalBytes, setPhotoOriginalBytes] = useState(0);
  const [photoOptimizing, setPhotoOptimizing] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/profile/me");

      const data = await res.json();
      setIsDemo(Boolean(data.isDemo));
      setIsPremium(Boolean(data.isPremium));

      if (data.profile) {
        setForm({
          full_name: data.profile.full_name || "",
          gender: data.profile.gender || "",
         
          birth_date: data.profile.birth_date
            ? data.profile.birth_date.split("T")[0]
            : "",
          birth_place: data.profile.birth_place || "",
          district: getCanonicalDistrict(data.profile.district) || "",
          religion: data.profile.religion || "",
          profile_for: data.profile.profile_for || "self",
          visibility: data.profile.visibility || "public",
          education: data.profile.education || "",
          occupation: data.profile.occupation || "",
          about_me: data.profile.about_me || "",
          height: data.profile.height || "",
          
          mother_tongue: data.profile.mother_tongue || "",
         
          annual_income: data.profile.annual_income || "",
          partner_preference: data.profile.partner_preference || "",
          image_url: data.profile.image_url || "",
          father_name: data.profile.father_name || "",
          mothe_baba: data.profile.mothe_baba || "",

          kaka_name: data.profile.kaka_name || "",

          mavshi: data.profile.mavshi || "",

          aatemama: data.profile.aatemama || "",

          father_occupation: data.profile.father_occupation || "",

          mother_name: data.profile.mother_name || "",

          brothers: data.profile.brothers || "",

          sisters: data.profile.sisters || "",

          maternal_uncle: data.profile.maternal_uncle || "",

          relatives: data.profile.relatives || "",

          address: data.profile.address || "",

          mobile: data.profile.mobile || "",

          whatsapp: data.profile.whatsapp || "",

          email: data.profile.email || "",
          custom_fields: normalizeCustomProfileFields(data.profile.custom_fields),
        });
      }
    } catch (error) {
      console.log(error);
    }

    setLoading(false);
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const updateCustomField = (section, index, key, value) => {
    setForm((current) => ({
      ...current,
      custom_fields: {
        ...current.custom_fields,
        [section]: current.custom_fields[section].map((field, fieldIndex) =>
          fieldIndex === index ? { ...field, [key]: value } : field
        ),
      },
    }));
  };

  const addCustomField = (section) => {
    setForm((current) => ({
      ...current,
      custom_fields: {
        ...current.custom_fields,
        [section]: [...current.custom_fields[section], { label: "", value: "" }],
      },
    }));
  };

  const removeCustomField = (section, index) => {
    setForm((current) => ({
      ...current,
      custom_fields: {
        ...current.custom_fields,
        [section]: current.custom_fields[section].filter((_, fieldIndex) => fieldIndex !== index),
      },
    }));
  };

  const renderCustomFields = (section) => (
    <div className="mt-5 rounded-xl border border-pink-200 bg-pink-50/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-gray-800">अतिरिक्त माहिती</h3>
        </div>
        <button
          type="button"
          onClick={() => addCustomField(section)}
          disabled={isDemo || form.custom_fields[section].length >= 12}
          className="rounded-lg border border-pink-300 bg-white px-4 py-2 font-medium text-pink-700 hover:bg-pink-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          + माहिती जोडा
        </button>
      </div>
      {form.custom_fields[section].map((field, index) => (
        <div key={`${section}-${index}`} className="mt-4 grid gap-3 rounded-lg border border-pink-100 bg-white p-3 md:grid-cols-[1fr_2fr_auto] md:items-start">
          <div>
            <label className="mb-1 block text-sm font-medium">Field चे नाव</label>
            <input
              value={field.label}
              maxLength={40}
              onChange={(event) => updateCustomField(section, index, "label", event.target.value)}
              placeholder="उदा. कॉलेज"
              className="w-full rounded-lg border p-3"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">माहिती</label>
            <textarea
              value={field.value}
              maxLength={1000}
              rows={2}
              onChange={(event) => updateCustomField(section, index, "value", event.target.value)}
              placeholder="माहिती लिहा"
              className="w-full rounded-lg border p-3"
            />
          </div>
          <button
            type="button"
            onClick={() => removeCustomField(section, index)}
            className="rounded-lg border border-red-200 px-3 py-2 text-red-700 hover:bg-red-50"
          >
            काढा
          </button>
        </div>
      ))}
      {form.custom_fields[section].length >= 12 && (
        <p className="mt-2 text-sm text-gray-600">एका विभागात जास्तीत जास्त 12 अतिरिक्त fields जोडता येतील.</p>
      )}
    </div>
  );

  const updateProfile = async (e) => {
    e.preventDefault();
    if (isDemo) return;

    const formData = new FormData();

    Object.entries(form).forEach(([key, value]) => {
      if (key !== "custom_fields") formData.append(key, value);
    });
    formData.append("custom_fields", JSON.stringify(form.custom_fields));

    if (photo) {
      formData.append("photo", photo);
    }

    formData.append("removePhoto", removePhoto ? "true" : "false");

    const res = await fetch("/api/profile/update", {
      method: "PUT",
      body: formData,
    });

    const data = await res.json();
    alert(data.message || (res.ok ? "प्रोफाइल अपडेट झाली." : "प्रोफाइल अपडेट करता आली नाही."));
    if (!res.ok) return;

    setRemovePhoto(false);
    setPhoto(null);
    fetchProfile();
  };

  if (loading) {
    return <div className="p-10 text-center">Loading...</div>;
  }

  const canUploadPhoto = isPremium && !isDemo;

  return (
  <div className="min-h-screen bg-gray-100 py-10 px-4">
    <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden">
      
      {/* Header */}
      <div className="bg-gradient-to-r from-pink-600 to-purple-600 p-8 text-white text-center">
        <h1 className="text-4xl font-bold">My Profile</h1>
        <p className="mt-2 text-pink-100">
          Complete your matrimony profile
        </p>
      </div>

      <div className="p-8">

        {isDemo && (
          <div className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            Cashfree review demo account — sample profile is read-only and is not saved to a database.
          </div>
        )}

       {/* Profile Photo */}

<div className="flex flex-col items-center mb-10">

{form.image_url && !removePhoto ? (
  <>
    <div className="relative">

      <Image
        src={getPremiumProfileImageUrl(form.image_url, { width: 480, height: 480 })}
        alt="Profile"
        width={192}
        height={192}
        sizes="192px"
        unoptimized
        className="w-48 h-48 rounded-full object-cover border-4 border-pink-500 shadow-xl"
      />

      {canUploadPhoto && (
        <label
          htmlFor="photo-upload"
          className="absolute bottom-2 right-2 w-12 h-12 bg-pink-600 text-white rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:bg-pink-700 transition"
          title="फोटो बदला"
        >
          📷
        </label>
      )}

    </div>

    <h2 className="mt-4 text-2xl font-bold text-gray-800">
      {form.full_name || "Profile"}
    </h2>

    <p className="text-gray-500 mb-4">
      Matrimony Profile
    </p>

    <button
      type="button"
      onClick={() => {
        setRemovePhoto(true);

        setForm({
          ...form,
          image_url: "",
        });
      }}
      className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-lg"
    >
      फोटो काढून टाका
    </button>
    {!canUploadPhoto && !isDemo && (
      <p className="mt-3 max-w-sm text-center text-sm text-amber-800">
        फोटो अपलोड किंवा बदलण्यासाठी <Link href="/dashboard/premium" className="font-semibold underline">Premium सदस्यत्व</Link> आवश्यक आहे. बाकी प्रोफाइल माहिती मोफत अपडेट करू शकता.
      </p>
    )}
  </>
) : (
  <>
    <div className="w-48 h-48 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 border-4 border-pink-300">
      No Photo
    </div>

    {canUploadPhoto ? (
      <label
        htmlFor="photo-upload"
        className="mt-4 bg-pink-600 hover:bg-pink-700 text-white px-5 py-2 rounded-lg cursor-pointer"
      >
        फोटो अपलोड करा
      </label>
    ) : !isDemo ? (
      <div className="mt-4 text-center">
        <p className="text-sm text-gray-600">फोटो अपलोड करण्यासाठी Premium सदस्यत्व आवश्यक आहे.</p>
        <Link href="/dashboard/premium" className="mt-2 inline-flex rounded-lg bg-pink-600 px-5 py-2 font-semibold text-white hover:bg-pink-700">Premium पहा</Link>
      </div>
    ) : null}
  </>
)}

<input
  id="photo-upload"
  type="file"
  accept="image/jpeg,image/png,image/webp,image/avif"
  disabled={!canUploadPhoto}
  className="hidden"
  onChange={async (e) => {
    const selectedFile = e.target.files?.[0];
    if (!canUploadPhoto || !selectedFile) return;
    setPhotoError("");
    setPhotoOptimizing(true);
    setPhotoOriginalBytes(selectedFile.size);
    try {
      setPhoto(await compressProfilePhoto(selectedFile));
    } catch (error) {
      setPhoto(null);
      setPhotoError(error.message || "फोटो optimize करता आली नाही.");
    } finally {
      setPhotoOptimizing(false);
      e.target.value = "";
    }
  }}
/>

{photoOptimizing && <p role="status" className="mt-3 text-sm text-slate-600">फोटो कमी आकारात optimize करत आहे…</p>}
{photoError && <p role="alert" className="mt-3 text-sm text-rose-700">{photoError}</p>}
{photo && (
  <p className="mt-3 text-sm text-gray-600">
    Optimize केलेली फोटो: {Math.ceil(photo.size / 1024)} KB
    {photoOriginalBytes > photo.size && ` (आधी ${Math.ceil(photoOriginalBytes / 1024)} KB)`}
  </p>
)}

</div>

<form
onSubmit={updateProfile}
className="space-y-10"
>
         {/* Personal Information */}

<div>
  <h2 className="text-2xl font-bold text-pink-600 border-b-2 border-pink-500 pb-2 mb-6">
    वैयक्तिक माहिती
  </h2>

  <div className="grid md:grid-cols-2 gap-5">

    <div>
      <label className="font-medium block mb-2">
        पूर्ण नाव
      </label>

      <input
        name="full_name"
        value={form.full_name}
        onChange={handleChange}
        placeholder="पूर्ण नाव"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        जन्म तारीख
      </label>

      <input
        type="date"
        name="birth_date"
        value={form.birth_date}
        onChange={handleChange}
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        जन्म स्थळ
      </label>

      <input
        name="birth_place"
        value={form.birth_place}
        onChange={handleChange}
        placeholder="जन्म स्थळ"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
      ज़िला
      </label>

      <select
        name="district"
        value={form.district}
        onChange={handleChange}
        className="w-full border rounded-lg p-3"
      >
        <option value="">जिल्हा निवडा</option>
        {MAHARASHTRA_DISTRICTS.map((district) => (
          <option key={district} value={district}>{district}</option>
        ))}
      </select>
    </div>

    <div>
      <label htmlFor="profile-caste" className="font-medium block mb-2">
        जात
      </label>

      <select
        id="profile-caste"
        name="religion"
        value={form.religion}
        onChange={handleChange}
        className="w-full border rounded-lg p-3"
      >
        <option value="">जात निवडा</option>
        <option value="Maratha Patil">मराठा पाटील</option>
        <option value="Deshmukh">देशमुख</option>
      </select>
    </div>

    <div>
      <label htmlFor="profile-for" className="font-medium block mb-2">
        ही प्रोफाइल कोणासाठी आहे?
      </label>
      <select
        id="profile-for"
        name="profile_for"
        value={form.profile_for}
        onChange={handleChange}
        disabled={isDemo}
        className="w-full border rounded-lg p-3"
      >
        {PROFILE_FOR_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
      <p className="mt-1 text-sm text-gray-500">नाव आणि लिंग ही प्रोफाइल ज्यांची आहे त्यांचीच भरा.</p>
    </div>

    <div>
      <label className="font-medium block mb-2">
        शिक्षण
      </label>

      <input
        name="education"
        value={form.education}
        onChange={handleChange}
        placeholder="शिक्षण"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        कुलदैवत
      </label>

      <input
        name="mother_tongue"
        value={form.mother_tongue}
        onChange={handleChange}
        placeholder="कुलदैवत"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        उंची
      </label>

      <input
        name="height"
        value={form.height}
        onChange={handleChange}
        placeholder="उंची"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        नोकरी / व्यवसाय
      </label>

      <input
        name="occupation"
        value={form.occupation}
        onChange={handleChange}
        placeholder="नोकरी / व्यवसाय"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        वार्षिक उत्पन्न
      </label>

      <input
        name="annual_income"
        value={form.annual_income}
        onChange={handleChange}
        placeholder="वार्षिक उत्पन्न"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        लिंग
      </label>

      <select
        name="gender"
        value={form.gender}
        onChange={handleChange}
        className="w-full border rounded-lg p-3"
      >
        <option value="">
          लिंग निवडा
        </option>

        <option value="male">
          पुरुष
        </option>

        <option value="female">
          महिला
        </option>
      </select>
    </div>

  </div>
</div>

{renderCustomFields("personal")}

<div className="rounded-xl border border-violet-200 bg-violet-50 p-5">
  <label htmlFor="profile-visibility" className="block font-semibold text-violet-950">
    प्रोफाइल कोण पाहू शकते?
  </label>
  <p className="mt-1 text-sm text-violet-800">
    सार्वजनिक: शोधात दिसेल आणि पात्र प्रीमियम सदस्य थेट संपर्क करू शकतील. खाजगी: फक्त मर्यादित माहिती दिसेल; पूर्ण माहिती, संदेश आणि कॉलसाठी तुमची विनंती मंजूर करावी लागेल.
  </p>
  <select
    id="profile-visibility"
    name="visibility"
    value={form.visibility}
    onChange={handleChange}
    disabled={isDemo}
    className="mt-3 w-full rounded-lg border border-violet-200 bg-white p-3 md:max-w-sm"
  >
    <option value="public">सार्वजनिक</option>
    <option value="private">खाजगी</option>
  </select>
</div>

         {/* Family Information */}

<div>
  <h2 className="text-2xl font-bold text-pink-600 border-b-2 border-pink-500 pb-2 mb-6">
    कौटुंबिक माहिती
  </h2>

  <div className="grid md:grid-cols-2 gap-5">

    <div>
      <label className="font-medium block mb-2">
        वडिलांचे नाव
      </label>

      <textarea
        name="father_name"
        value={form.father_name}
        onChange={handleChange}
        rows={4}
        placeholder="वडिलांचे संपूर्ण नाव, पत्ता, व्यवसाय"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        वडिलांचा व्यवसाय
      </label>

      <textarea
        name="father_occupation"
        value={form.father_occupation}
        onChange={handleChange}
        rows={4}
        placeholder="वडिलांचा व्यवसाय"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        मोठे बाबा
      </label>

      <textarea
        name="mothe_baba"
        value={form.mothe_baba}
        onChange={handleChange}
        rows={4}
        placeholder="मोठे बाबा यांची माहिती"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        काका
      </label>

      <textarea
        name="kaka_name"
        value={form.kaka_name}
        onChange={handleChange}
        rows={4}
        placeholder="काका यांची माहिती"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        आईचे नाव
      </label>

      <input
        name="mother_name"
        value={form.mother_name}
        onChange={handleChange}
        placeholder="आईचे नाव"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        मावशी
      </label>

      <textarea
        name="mavshi"
        value={form.mavshi}
        onChange={handleChange}
        rows={4}
        placeholder="मावशी यांची माहिती"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        आत्तेमामा
      </label>

      <textarea
        name="aatemama"
        value={form.aatemama}
        onChange={handleChange}
        rows={4}
        placeholder="आत्तेमामा यांची माहिती"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        बहिण
      </label>

      <textarea
        name="sisters"
        value={form.sisters}
        onChange={handleChange}
        rows={4}
        placeholder="बहिणींची माहिती"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        भाऊ
      </label>

      <textarea
        name="brothers"
        value={form.brothers}
        onChange={handleChange}
        rows={4}
        placeholder="भावांची माहिती"
        className="w-full border rounded-lg p-3"
      />
    </div>

    <div>
      <label className="font-medium block mb-2">
        मामा
      </label>

      <textarea
        name="maternal_uncle"
        value={form.maternal_uncle}
        onChange={handleChange}
        rows={4}
        placeholder="मामांची माहिती"
        className="w-full border rounded-lg p-3"
      />
    </div>

  </div>
</div>

{renderCustomFields("family")}

{/* Partner Preference */}

<div>
  <h2 className="text-2xl font-bold text-pink-600 border-b-2 border-pink-500 pb-2 mb-6">
    वधू / वर अपेक्षा
  </h2>

  <div>
    <label className="font-medium block mb-2">
      अपेक्षित जोडीदाराबद्दल माहिती
    </label>

    <textarea
      name="partner_preference"
      value={form.partner_preference}
      onChange={handleChange}
      rows={6}
      placeholder="उंची, शिक्षण, व्यवसाय, कुटुंब, स्वभाव व इतर अपेक्षा लिहा..."
      className="w-full border rounded-lg p-3"
    />
  </div>
</div>
{/* Contact Information */}

<div>
  <h2 className="text-2xl font-bold text-pink-600 border-b-2 border-pink-500 pb-2 mb-6">
    संपर्क माहिती
  </h2>

  <div>
    <label className="font-medium block mb-2" htmlFor="profile-mobile">
      मोबाईल क्रमांक
    </label>
    <input
      id="profile-mobile"
      type="tel"
      name="mobile"
      value={form.mobile}
      onChange={handleChange}
      placeholder="उदा. +91 98765 43210"
      className="mb-5 w-full rounded-lg border p-3"
    />
    <p className="-mt-3 mb-5 text-sm text-gray-500">हा क्रमांक Premium सदस्यांना कॉलसाठी दिसेल.</p>
  </div>

  <div>
    <label className="font-medium block mb-2">
      पत्ता व संपर्क
    </label>

    <textarea
      name="address"
      value={form.address}
      onChange={handleChange}
      rows={5}
      placeholder="संपूर्ण पत्ता व इतर संपर्क माहिती"
      className="w-full border rounded-lg p-3"
    />
  </div>
</div>
          <button
            type="submit"
            disabled={isDemo || photoOptimizing}
            className="w-full rounded-xl bg-pink-600 py-4 text-lg font-semibold text-white hover:bg-pink-700 disabled:cursor-not-allowed disabled:bg-gray-400"
          >
              {isDemo ? "डेमो प्रोफाइल — फक्त पाहण्यासाठी" : photoOptimizing ? "फोटो optimize होत आहे…" : "प्रोफाइल अपडेट करा"}
          </button>
        </form>
      </div>
    </div>
  </div>
);
}

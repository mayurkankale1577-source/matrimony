"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PROFILE_FOR_OPTIONS } from "@/lib/profile-for";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState("");
  const [profileFor, setProfileFor] = useState("self");
  const [caste, setCaste] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setMessage("");
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullName,
          gender,
          profile_for: profileFor,
          caste,
          email,
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage(data.message || "नोंदणी करता आली नाही. कृपया पुन्हा प्रयत्न करा.");
        return;
      }

      router.replace("/login");
    } catch {
      setMessage("सर्व्हरशी संपर्क होऊ शकला नाही. कृपया पुन्हा प्रयत्न करा.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100svh-170px)] flex items-start min-[850px]:items-center justify-center bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-600 px-4 py-4">
      <div className="w-full max-w-md">
        <form
          onSubmit={handleSubmit}
          className="bg-white/95 backdrop-blur-md shadow-2xl rounded-2xl p-6"
        >
          <div className="text-center mb-5">
            <h1 className="text-3xl font-bold text-pink-600">
              वधूवर नोंदणी
            </h1>
  
            <p className="text-gray-500 mt-2">
              आपले खाते तयार करा ❤️
            </p>
          </div>
  
          <div className="mb-3">
            <label className="block mb-2 text-gray-700 font-medium">
              पूर्ण नाव
            </label>
  
            <input
              type="text"
              placeholder="तुमचे पूर्ण नाव लिहा"
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={fullName}
              onChange={(e) =>
                setFullName(e.target.value)
              }
            />
          </div>

          <div className="mb-3">
            <label htmlFor="registration-profile-for" className="block mb-2 text-gray-700 font-medium">
              ही नोंदणी कोणासाठी?
            </label>
            <select
              id="registration-profile-for"
              value={profileFor}
              onChange={(e) => setProfileFor(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-pink-500"
            >
              {PROFILE_FOR_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">नाव आणि लिंग हे ज्या व्यक्तीची वधूवर प्रोफाइल आहे त्याचे भरा.</p>
          </div>
  
          <div className="mb-3">
            <label className="block mb-2 text-gray-700 font-medium">
              लिंग
            </label>
  
            <select
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={gender}
              onChange={(e) =>
                setGender(e.target.value)
              }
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

          <div className="mb-3">
            <label htmlFor="registration-caste" className="block mb-2 text-gray-700 font-medium">
              जात
            </label>
            <select
              id="registration-caste"
              required
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={caste}
              onChange={(e) => setCaste(e.target.value)}
            >
              <option value="">जात निवडा</option>
              <option value="Maratha Patil">मराठा पाटील</option>
              <option value="Deshmukh">देशमुख</option>
            </select>
          </div>
  
          <div className="mb-3">
            <label className="block mb-2 text-gray-700 font-medium">
              ईमेल
            </label>
  
            <input
              type="email"
              placeholder="तुमचा ईमेल लिहा"
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
            />
          </div>
  
          <div className="mb-4">
            <label className="block mb-2 text-gray-700 font-medium">
              पासवर्ड
            </label>
  
            <input
              type="password"
              placeholder="पासवर्ड तयार करा"
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
            />
          </div>
  
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-pink-600 hover:bg-pink-700 text-white py-2.5 rounded-lg font-semibold transition"
          >
            {isSubmitting ? "नोंदणी सुरू आहे..." : "नोंदणी करा"}
          </button>
  
          {message && (
            <div
              className={`mt-4 text-center text-sm font-medium ${
                message.toLowerCase().includes("success") || message.includes("यशस्वी")
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {message}
            </div>
          )}
  
          <div className="text-center mt-3">
            <p className="text-gray-600">
              आधीपासून खाते आहे?
            </p>
  
            <a
              href="/login"
              className="text-pink-600 font-semibold hover:underline"
            >
              लॉगिन करा
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}

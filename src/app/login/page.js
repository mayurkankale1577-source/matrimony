"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loginUser = async (e) => {
    e.preventDefault();

    const res = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    const data = await res.json();
    const translatedMessages = {
      "Email and Password required": "कृपया ईमेल आणि पासवर्ड भरा.",
      "Invalid Email": "हा ईमेल नोंदणीकृत नाही.",
      "Invalid Password": "पासवर्ड चुकीचा आहे.",
      "JWT Secret Missing": "लॉगिन सेवा सध्या उपलब्ध नाही.",
      "Server Error": "काहीतरी चुकले. कृपया पुन्हा प्रयत्न करा.",
      "Login Success": "लॉगिन यशस्वी झाले.",
    };
    alert(translatedMessages[data.message] || data.message || "लॉगिन करता आले नाही.");

if (res.ok) {
  const requestedPath = new URLSearchParams(window.location.search).get("next");
  const destination = requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
    ? requestedPath
    : "/dashboard";
  window.location.href = destination;
}
  };

  return (
    <div className="min-h-[calc(100svh-170px)] flex items-start min-[850px]:items-center justify-center bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-600 px-4 py-4">
      <div className="w-full max-w-md">
        <form
          onSubmit={loginUser}
          className="bg-white/95 backdrop-blur-md shadow-2xl rounded-2xl p-6"
        >
          <div className="text-center mb-5">
            <h1 className="text-3xl font-bold text-pink-600">
              वधूवर मंडळ
            </h1>
  
            <p className="text-gray-500 mt-2">
              पुन्हा स्वागत आहे ❤️
            </p>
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
              placeholder="तुमचा पासवर्ड लिहा"
              className="w-full border border-gray-300 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
            />
            <div className="mt-2 text-right">
              <Link href="/forgot-password" className="text-sm font-semibold text-pink-600 hover:underline">
                पासवर्ड विसरलात?
              </Link>
            </div>
          </div>
  
          <button
            type="submit"
            className="w-full bg-pink-600 hover:bg-pink-700 text-white py-2.5 rounded-lg font-semibold transition"
          >
            लॉगिन करा
          </button>
  
          <div className="text-center mt-3">
            <p className="text-gray-600">
              खाते नाहीये?
            </p>
  
            <a
              href="/register"
              className="text-pink-600 font-semibold hover:underline"
            >
              नवीन नोंदणी करा
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}

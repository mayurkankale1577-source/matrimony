"use client";

import Link from "next/link";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSending(true);
    setMessage("");
    setError(false);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not request a password reset.");
      setMessage(data.message);
    } catch (submitError) {
      setError(true);
      setMessage(submitError.message || "Could not request a password reset.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-600 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-white/95 p-8 shadow-2xl backdrop-blur-md">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-pink-600">Forgot password?</h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">Enter the email linked to your account. If it exists, we’ll send a one-time reset link that expires in 30 minutes.</p>
        </div>

        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm font-medium text-gray-700">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              className="mt-2 w-full rounded-lg border border-gray-300 p-3 focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </label>

          {message && (
            <p role="status" className={`rounded-lg p-3 text-sm ${error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
              {message}
            </p>
          )}

          <button disabled={sending} className="w-full rounded-lg bg-pink-600 py-3 font-semibold text-white hover:bg-pink-700 disabled:opacity-60">
            {sending ? "Sending…" : "Send reset link"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Remembered it? <Link href="/login" className="font-semibold text-pink-600 hover:underline">Back to login</Link>
        </p>
      </section>
    </main>
  );
}

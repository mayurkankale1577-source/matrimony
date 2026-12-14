"use client";

import Link from "next/link";
import { useState } from "react";

export default function ResetPasswordForm({ token }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError(false);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword, confirmPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not reset password.");
      setComplete(true);
      setMessage(data.message);
      window.history.replaceState(null, "", "/reset-password?complete=1");
    } catch (submitError) {
      setError(true);
      setMessage(submitError.message || "Could not reset password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-2xl bg-white/95 p-8 shadow-2xl backdrop-blur-md">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-pink-600">Set a new password</h1>
        <p className="mt-3 text-sm text-gray-600">Choose a password with at least 8 characters.</p>
      </div>

      {!token ? (
        <p className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">This reset link is missing or invalid. Request a new one.</p>
      ) : complete ? (
        <div className="mt-6 space-y-4 text-center">
          <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>
          <Link href="/login" className="inline-block rounded-lg bg-pink-600 px-6 py-3 font-semibold text-white hover:bg-pink-700">Go to login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-sm font-medium text-gray-700">
            New password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="mt-2 w-full rounded-lg border border-gray-300 p-3 focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Confirm new password
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="mt-2 w-full rounded-lg border border-gray-300 p-3 focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </label>
          {message && <p role="status" className={`rounded-lg p-3 text-sm ${error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>{message}</p>}
          <button disabled={saving} className="w-full rounded-lg bg-pink-600 py-3 font-semibold text-white hover:bg-pink-700 disabled:opacity-60">
            {saving ? "Saving…" : "Reset password"}
          </button>
        </form>
      )}

      {!complete && <p className="mt-6 text-center text-sm"><Link href="/forgot-password" className="font-semibold text-pink-600 hover:underline">Request another reset link</Link></p>}
    </section>
  );
}

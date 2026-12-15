"use client";

import Link from "next/link";
import { useState } from "react";

export default function DeleteAccountForm() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function deleteAccount(event) {
    event.preventDefault();
    if (confirmation !== "DELETE") {
      setError("कृपया पुष्टीसाठी DELETE टाइप करा.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmation }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "खाते delete करता आले नाही.");
      window.location.assign("/");
    } catch (requestError) {
      setError(requestError.message || "खाते delete करता आले नाही.");
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-rose-700">खाते व्यवस्थापन</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">खाते कायमचे delete करा</h1>
      <div className="mt-5 rounded-xl bg-rose-50 p-4 text-sm leading-6 text-rose-950">
        <p className="font-semibold">ही कृती परत undo करता येणार नाही.</p>
        <p className="mt-1">तुमची प्रोफाइल, फोटो, likes, messages, contact requests आणि notifications delete होतील. Messages या दोन्ही सदस्यांच्या conversationमधूनही हटतील.</p>
      </div>

      <form onSubmit={deleteAccount} className="mt-6 space-y-4">
        <label className="block text-sm font-medium text-slate-700">
          Passwordने पुष्टी करा
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            disabled={busy}
            className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          पुष्टीसाठी DELETE टाइप करा
          <input
            type="text"
            autoComplete="off"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            required
            disabled={busy}
            className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3"
          />
        </label>
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        <div className="flex flex-wrap gap-3 pt-2">
          <button type="submit" disabled={busy || !password || confirmation !== "DELETE"} className="min-h-11 rounded-lg bg-rose-700 px-5 py-2 font-semibold text-white hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? "Delete करत आहे…" : "माझे खाते कायमचे delete करा"}
          </button>
          <Link href="/dashboard" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-5 py-2 font-semibold text-slate-700 hover:bg-slate-50">रद्द करा</Link>
        </div>
      </form>
    </section>
  );
}

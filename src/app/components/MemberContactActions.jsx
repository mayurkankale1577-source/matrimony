"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import LikeButton from "@/app/components/LikeButton";

export default function MemberContactActions({
  targetId,
  showLike = false,
  visibility = "public",
  loggedIn,
  isOwner,
  isPremium,
  phone = "",
  initialState = {},
}) {
  const router = useRouter();
  const [blockedByYou, setBlockedByYou] = useState(Boolean(initialState.blockedByYou));
  const [blockedYou, setBlockedYou] = useState(Boolean(initialState.blockedYou));
  const [requestStatus, setRequestStatus] = useState(initialState.requestStatus || null);
  const [incomingRequest] = useState(Boolean(initialState.incomingRequest));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function sendRequest() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/contact-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiverId: targetId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "संपर्क विनंती पाठवता आली नाही.");
      setRequestStatus(data.status);
    } catch (error) {
      setMessage(error.message || "संपर्क विनंती पाठवता आली नाही.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleBlock() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/blocks", {
        method: blockedByYou ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: targetId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "ही कृती करता आली नाही.");
      setBlockedByYou(!blockedByYou);
      if (!blockedByYou) setRequestStatus(null);
      router.refresh();
    } catch (error) {
      setMessage(error.message || "ही कृती करता आली नाही.");
    } finally {
      setBusy(false);
    }
  }

  if (isOwner) {
    return <p className="rounded-lg bg-violet-50 px-4 py-3 text-sm font-medium text-violet-800">
      तुमची प्रोफाइल {visibility === "private" ? "खाजगी आहे" : "सार्वजनिक आहे"}.
    </p>;
  }

  if (!loggedIn) {
    return <Link href="/login" className="rounded-xl bg-pink-600 px-6 py-3 font-semibold text-white hover:bg-pink-700">संपर्कासाठी लॉगिन करा</Link>;
  }

  if (blockedByYou) {
    return <div className="flex flex-wrap items-center gap-3">
      <p className="text-sm text-slate-600">तुम्ही हा सदस्य ब्लॉक केला आहे.</p>
      <button type="button" disabled={busy} onClick={toggleBlock} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">अनब्लॉक करा</button>
      {message && <p role="status" className="w-full text-sm text-rose-700">{message}</p>}
    </div>;
  }

  if (blockedYou) {
    return <p className="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-700">या सदस्याने संपर्क मर्यादित केला आहे.</p>;
  }

  if (visibility === "private" && requestStatus !== "accepted") {
    return <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {incomingRequest ? (
          <Link href="/dashboard/contact-requests" className="rounded-xl bg-violet-100 px-5 py-3 font-semibold text-violet-800">तुमच्यासाठी विनंती आली आहे · पहा</Link>
        ) : requestStatus === "pending" ? (
          <span className="rounded-xl bg-amber-50 px-5 py-3 font-semibold text-amber-800">विनंती पाठवली · उत्तराची प्रतीक्षा</span>
        ) : requestStatus === "declined" ? (
          <button type="button" disabled={busy} onClick={sendRequest} className="rounded-xl bg-pink-600 px-6 py-3 font-semibold text-white hover:bg-pink-700 disabled:opacity-60">पुन्हा विनंती पाठवा</button>
        ) : (
          <button type="button" disabled={busy} onClick={sendRequest} className="rounded-xl bg-pink-600 px-6 py-3 font-semibold text-white hover:bg-pink-700 disabled:opacity-60">{busy ? "पाठवत आहे…" : "संपर्क विनंती पाठवा"}</button>
        )}
        <button type="button" disabled={busy} onClick={toggleBlock} className="rounded-xl border border-rose-200 px-5 py-3 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">ब्लॉक करा</button>
      </div>
      <p className="text-sm text-slate-600">विनंती स्वीकारल्यावरच तुम्ही या सदस्याला संदेश किंवा कॉल करू शकाल.</p>
      {message && <p role="status" className="text-sm text-rose-700">{message}</p>}
      <Link href="/dashboard/contact-requests" className="inline-block text-sm font-semibold text-pink-700 underline">माझ्या पाठवलेल्या विनंत्या पहा</Link>
    </div>;
  }

  return <div className="grid w-full grid-cols-2 items-center gap-3 sm:flex sm:w-auto sm:flex-wrap">
    {showLike && <div className="w-full sm:w-auto"><LikeButton userId={targetId} /></div>}
    <button type="button" disabled={busy} onClick={toggleBlock} className="w-full rounded-xl border border-rose-200 px-5 py-3 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60 sm:w-auto">ब्लॉक करा</button>
    <Link href={isPremium ? `/dashboard/messages/${targetId}` : "/dashboard/premium"} className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-center font-semibold text-white hover:bg-blue-700 sm:w-auto sm:px-6">💬 संदेश</Link>
    {isPremium ? phone ? (
      <a href={`tel:${phone}`} className="flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-center font-semibold text-white hover:bg-emerald-700 sm:w-auto sm:px-6">📞 कॉल</a>
    ) : <span className="flex min-h-11 w-full items-center justify-center rounded-xl bg-slate-100 px-3 py-2 text-center text-sm text-slate-600">फोन नंबर जोडलेला नाही</span> : (
      <Link href="/dashboard/premium" className="flex w-full items-center justify-center rounded-xl bg-emerald-600 px-3 py-3 text-center font-semibold text-white hover:bg-emerald-700 sm:w-auto sm:px-6">📞 कॉलसाठी Premium घ्या</Link>
    )}
    {message && <p role="status" className="col-span-2 w-full text-sm text-rose-700 sm:col-span-1">{message}</p>}
  </div>;
}

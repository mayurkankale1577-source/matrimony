"use client";

import { useEffect, useState } from "react";

export default function ContactRequestsPanel({ currentUserId }) {
  const [requests, setRequests] = useState([]);
  const [blockedMembers, setBlockedMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all(["/api/contact-requests", "/api/blocks"].map((url) => fetch(url, { cache: "no-store" })))
      .then(async ([requestResponse, blocksResponse]) => {
        const [requestData, blocksData] = await Promise.all([requestResponse.json(), blocksResponse.json()]);
        if (!requestResponse.ok) throw new Error(requestData.message || "विनंत्या लोड करता आल्या नाहीत.");
        if (!blocksResponse.ok) throw new Error(blocksData.message || "ब्लॉक केलेले सदस्य लोड करता आले नाहीत.");
        setRequests(requestData.requests || []);
        setBlockedMembers(blocksData.members || []);
      })
      .catch((error) => setMessage(error.message || "विनंत्या लोड करता आल्या नाहीत."))
      .finally(() => setLoading(false));
  }, []);

  async function updateRequest(requestId, status) {
    setBusyId(requestId);
    setMessage("");
    try {
      const response = await fetch("/api/contact-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: requestId, status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "विनंती अपडेट करता आली नाही.");
      setRequests((items) => items.map((item) => item.id === requestId ? { ...item, status } : item));
    } catch (error) {
      setMessage(error.message || "विनंती अपडेट करता आली नाही.");
    } finally {
      setBusyId(null);
    }
  }

  async function blockMember(requestId, memberId) {
    setBusyId(requestId);
    setMessage("");
    try {
      const response = await fetch("/api/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: memberId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "सदस्य ब्लॉक करता आला नाही.");
      setRequests((items) => items.filter((item) => Number(item.sender_id) !== Number(memberId) && Number(item.receiver_id) !== Number(memberId)));
      setBlockedMembers((items) => [{ id: memberId, full_name: requests.find((item) => item.id === requestId)?.sender_name || "सदस्य" }, ...items]);
    } catch (error) {
      setMessage(error.message || "सदस्य ब्लॉक करता आला नाही.");
    } finally {
      setBusyId(null);
    }
  }

  async function unblockMember(memberId) {
    setBusyId(memberId);
    setMessage("");
    try {
      const response = await fetch("/api/blocks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: memberId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "सदस्य अनब्लॉक करता आला नाही.");
      setBlockedMembers((items) => items.filter((item) => Number(item.id) !== Number(memberId)));
    } catch (error) {
      setMessage(error.message || "सदस्य अनब्लॉक करता आला नाही.");
    } finally {
      setBusyId(null);
    }
  }

  const incoming = requests.filter((item) => Number(item.receiver_id) === Number(currentUserId));
  const outgoing = requests.filter((item) => Number(item.sender_id) === Number(currentUserId));

  if (loading) return <p className="rounded-xl border bg-white p-6 text-slate-600">विनंत्या लोड होत आहेत…</p>;

  return (
    <div className="space-y-8">
      {message && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">{message}</p>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b p-5">
          <h2 className="text-xl font-bold text-slate-900">आलेल्या संपर्क विनंत्या</h2>
          <p className="mt-1 text-sm text-slate-600">स्वीकारल्यानंतरच त्या सदस्याला खाजगी प्रोफाइलवर संदेश किंवा कॉल करता येईल.</p>
        </div>
        {incoming.length ? <ul className="divide-y divide-slate-100">
          {incoming.map((item) => (
            <li key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-slate-900">{item.sender_name || "सदस्य"}</p>
                <p className="mt-1 text-sm text-slate-500">संपर्क विनंती · {new Date(item.created_at).toLocaleDateString("mr-IN")}</p>
              </div>
              {item.status === "pending" ? <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busyId === item.id} onClick={() => updateRequest(item.id, "accepted")} className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">स्वीकारा</button>
                <button type="button" disabled={busyId === item.id} onClick={() => updateRequest(item.id, "declined")} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">नाकारा</button>
                <button type="button" disabled={busyId === item.id} onClick={() => blockMember(item.id, item.sender_id)} className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-60">ब्लॉक करा</button>
              </div> : <span className={`rounded-full px-3 py-1 text-sm font-medium ${item.status === "accepted" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{item.status === "accepted" ? "स्वीकारली" : "नाकारी"}</span>}
            </li>
          ))}
        </ul> : <p className="p-6 text-sm text-slate-600">सध्या कोणतीही प्रलंबित विनंती नाही.</p>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b p-5">
          <h2 className="text-xl font-bold text-slate-900">तुम्ही पाठवलेल्या विनंत्या</h2>
        </div>
        {outgoing.length ? <ul className="divide-y divide-slate-100">
          {outgoing.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 p-5">
              <span className="font-medium text-slate-900">{item.receiver_name || "सदस्य"}</span>
              <span className={`rounded-full px-3 py-1 text-sm font-medium ${item.status === "accepted" ? "bg-emerald-50 text-emerald-700" : item.status === "declined" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-800"}`}>
                {item.status === "accepted" ? "स्वीकारली" : item.status === "declined" ? "नाकारी" : "प्रलंबित"}
              </span>
            </li>
          ))}
        </ul> : <p className="p-6 text-sm text-slate-600">तुम्ही अजून कोणतीही विनंती पाठवलेली नाही.</p>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b p-5">
          <h2 className="text-xl font-bold text-slate-900">ब्लॉक केलेले सदस्य</h2>
          <p className="mt-1 text-sm text-slate-600">अनब्लॉक केल्यावर ते पुन्हा तुमची सार्वजनिक प्रोफाइल पाहू शकतील.</p>
        </div>
        {blockedMembers.length ? <ul className="divide-y divide-slate-100">
          {blockedMembers.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-4 p-5">
              <span className="font-medium text-slate-900">{member.full_name || "सदस्य"}</span>
              <button type="button" disabled={busyId === member.id} onClick={() => unblockMember(member.id)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">अनब्लॉक करा</button>
            </li>
          ))}
        </ul> : <p className="p-6 text-sm text-slate-600">तुम्ही कोणालाही ब्लॉक केलेले नाही.</p>}
      </section>
    </div>
  );
}

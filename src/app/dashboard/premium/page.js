"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import Link from "next/link";

function formatExpiry(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("mr-IN", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
}

export default function PremiumPage() {
  const [phone, setPhone] = useState("");
  const [membershipState, setMembershipState] = useState("loading");
  const [premiumExpiry, setPremiumExpiry] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [sdkReady, setSdkReady] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/profile/me", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!alive) return;
        if (!data) {
          setMembershipState("error");
          return;
        }
        const profilePhone = data?.profile?.mobile;
        if (profilePhone) setPhone(String(profilePhone));
        setPremiumExpiry(data.premiumExpiry || null);
        setMembershipState(data.isPremium ? "active" : "inactive");
      })
      .catch(() => alive && setMembershipState("error"));

    const orderId = new URLSearchParams(window.location.search).get("order_id");
    if (orderId) {
      setNotice({ type: "loading", text: "पेमेंटची स्थिती तपासत आहोत…" });
      fetch("/api/payment/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      })
        .then(async (response) => {
          const result = await response.json();
          if (!alive) return;
          if (response.ok && result.success) {
            setMembershipState("active");
            setNotice({ type: "success", text: "पेमेंट यशस्वी! तुमचे 12 महिन्यांचे Premium सक्रिय झाले आहे." });
          } else if (response.ok && result.status === "PENDING") {
            setNotice({ type: "pending", text: "पेमेंट अजून पूर्ण झाल्याची पुष्टी आलेली नाही. काही वेळाने पुन्हा तपासा." });
          } else {
            setNotice({ type: "error", text: result.message || "पेमेंटची पुष्टी होऊ शकली नाही. पैसे कट झाले असतील तर support शी संपर्क करा." });
          }
        })
        .catch(() => alive && setNotice({ type: "error", text: "पेमेंटची स्थिती तपासता आली नाही. कृपया पुन्हा प्रयत्न करा." }));
    }

    return () => { alive = false; };
  }, []);

  async function startPayment() {
    if (busy || membershipState !== "inactive") return;
    const normalizedPhone = phone.replace(/\D/g, "").slice(-10);
    if (!/^\d{10}$/.test(normalizedPhone)) {
      setNotice({ type: "error", text: "कृपया वैध 10 अंकी मोबाइल क्रमांक भरा." });
      return;
    }
    if (!window.Cashfree) {
      setNotice({ type: "error", text: "पेमेंट सेवा लोड झाली नाही. पेज refresh करून पुन्हा प्रयत्न करा." });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/payment/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerPhone: normalizedPhone }),
      });
      const order = await response.json();
      if (!response.ok) {
        throw new Error(order.debug ? `${order.message} (${order.debug})` : order.message || "पेमेंट सुरू करता आले नाही.");
      }

      const cashfree = window.Cashfree({ mode: order.environment === "sandbox" ? "sandbox" : "production" });
      const result = await cashfree.checkout({
        paymentSessionId: order.paymentSessionId,
        redirectTarget: "_self",
      });
      if (result?.error) {
        throw new Error(result.error.message || "Cashfree checkout उघडता आले नाही.");
      }
    } catch (error) {
      setNotice({ type: "error", text: error.message || "पेमेंट सुरू करता आले नाही. पुन्हा प्रयत्न करा." });
      setBusy(false);
    }
  }

  const noticeColors = {
    loading: "border-blue-200 bg-blue-50 text-blue-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    pending: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-rose-200 bg-rose-50 text-rose-800",
  };

  return (
    <>
      {membershipState === "inactive" && <Script
        src="https://sdk.cashfree.com/js/v3/cashfree.js"
        strategy="afterInteractive"
        onReady={() => setSdkReady(true)}
        onError={() => setNotice({ type: "error", text: "Cashfree पेमेंट सेवा लोड झाली नाही. कृपया पेज refresh करा." })}
      />}
      <main className="mx-auto max-w-3xl px-4 py-10">
        <section className="rounded-2xl border border-pink-100 bg-white p-6 shadow-sm sm:p-9">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-700">Premium Membership</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">12 महिन्यांचे Premium सदस्यत्व</h1>
          <p className="mt-3 leading-7 text-slate-600">सदस्य संपर्क तपशील, संदेश सुविधा आणि उपलब्ध Biodata download/print वापरा.</p>

          {membershipState === "loading" && (
            <div role="status" className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-800">तुमच्या सदस्यत्वाची स्थिती तपासत आहोत…</div>
          )}

          {membershipState === "error" && (
            <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
              सदस्यत्वाची स्थिती तपासता आली नाही. पुन्हा तपासण्यासाठी पेज refresh करा.
            </div>
          )}

          {membershipState === "active" ? (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
              <h2 className="text-xl font-bold">✓ तुमचे Premium सदस्यत्व सक्रिय आहे</h2>
              {premiumExpiry && <p className="mt-2 text-sm">वैधता: {formatExpiry(premiumExpiry)} पर्यंत</p>}
              <p className="mt-2 text-sm">Premium सुविधांसाठी पुन्हा पेमेंट करण्याची गरज नाही.</p>
              <Link href="/dashboard" className="mt-4 inline-flex rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800">Dashboard वर जा</Link>
            </div>
          ) : membershipState === "inactive" ? (
            <>
              <div className="mt-6 rounded-xl bg-pink-50 p-5">
                <p className="text-3xl font-bold text-slate-900">₹200 <span className="text-base font-medium text-slate-600">/ 12 महिने</span></p>
                <p className="mt-1 text-sm text-slate-600">एकदाच पेमेंट. Auto-renewal नाही.</p>
              </div>

              {notice && <div role="status" className={`mt-5 rounded-lg border p-4 text-sm ${noticeColors[notice.type] || noticeColors.error}`}>{notice.text}</div>}

              <label htmlFor="premium-phone" className="mt-6 block text-sm font-semibold text-slate-800">पेमेंटसाठी मोबाइल क्रमांक</label>
              <input
                id="premium-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="10 अंकी मोबाइल क्रमांक"
                maxLength={16}
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-100"
              />
              <p className="mt-2 text-xs text-slate-500">हा क्रमांक Cashfree checkout साठी वापरला जाईल.</p>

              <button
                type="button"
                onClick={startPayment}
                disabled={busy || !sdkReady}
                className="mt-6 w-full rounded-lg bg-pink-600 px-5 py-3 font-semibold text-white hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Cashfree उघडत आहे…" : sdkReady ? "Cashfree द्वारे ₹200 भरा" : "पेमेंट सेवा लोड होत आहे…"}
              </button>

              <p className="mt-4 text-center text-xs leading-5 text-slate-500">
                पेमेंट Cashfree च्या सुरक्षित checkout वर पूर्ण होईल. पेमेंट पुष्टी झाल्यावर Premium आपोआप सक्रिय होईल. मदतीसाठी <Link className="text-pink-700 underline" href="/contact-us">Contact Us</Link>.
              </p>
              <p className="mt-3 text-center text-xs text-slate-500">पेमेंट करून तुम्ही <Link className="underline" href="/terms">Terms &amp; Conditions</Link> आणि <Link className="underline" href="/refund-policy">Refund Policy</Link> मान्य करता.</p>
            </>
          ) : null}
        </section>
      </main>
    </>
  );
}

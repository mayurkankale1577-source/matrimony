"use client";

import { useState } from "react";

export default function LikeButton({ userId, initialLiked = false, compact = false }) {
  const [liked, setLiked] = useState(initialLiked);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLike() {
    if (loading) return;
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/likes/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to_user_id: userId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        setMessage(data.message || "Likes are temporarily unavailable. Please try again later.");
      } else {
        setLiked(data.liked);
      }
    } catch {
      setMessage("Likes are temporarily unavailable. Please try again later.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={compact ? "w-auto min-w-0" : "w-full min-w-0 sm:w-auto"}>
      <button
        type="button"
        onClick={handleLike}
        disabled={loading}
        aria-pressed={liked}
        className={`${compact ? "w-auto" : "w-full sm:w-auto"} flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-3 py-2 transition hover:bg-pink-50 disabled:cursor-wait disabled:opacity-60`}
      >
        <span className={`text-3xl transition-all duration-300 ${liked ? "scale-110 text-red-500" : "text-gray-400"}`} aria-hidden="true">♥</span>
        <span className="font-medium text-black">{loading ? "Saving…" : liked ? "Liked" : "Like"}</span>
      </button>
      {message && <p role="status" className="mt-1 max-w-40 text-xs leading-4 text-amber-700">{message}</p>}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

function base64UrlToBytes(value) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export default function NotificationBell({ isDemo = false }) {
  const router = useRouter();
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [vapidPublicKey, setVapidPublicKey] = useState("");
  const [pushState, setPushState] = useState("loading");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function refreshNotifications(backfillRecent = false) {
    try {
      const url = backfillRecent
        ? "/api/notifications?backfill=recent"
        : "/api/notifications";
      const response = await fetch(url, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not load notifications.");
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      setVapidPublicKey(data.vapidPublicKey || "");
      setMessage("");
    } catch (error) {
      setMessage(error.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshNotifications(true);
    const timer = window.setInterval(refreshNotifications, 15_000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshNotifications(true);
    };
    const closeOnOutsideClick = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      document.removeEventListener("pointerdown", closeOnOutsideClick);
    };
  }, []);

  useEffect(() => {
    if (isDemo) {
      setPushState("unavailable");
      return;
    }
    if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPushState("unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setPushState("denied");
      return;
    }
    navigator.serviceWorker.getRegistration("/").then((registration) => {
      if (!registration || !vapidPublicKey) {
        setPushState("disabled");
        return;
      }
      registration.pushManager.getSubscription().then((subscription) => {
        setPushState(subscription ? "enabled" : "disabled");
      });
    }).catch(() => setPushState("disabled"));
  }, [isDemo, vapidPublicKey]);

  async function enablePush() {
    if (!vapidPublicKey) {
      setMessage("Push setup is not finished on the server yet.");
      return;
    }
    if (!window.isSecureContext) {
      setMessage("Push notifications need the secure HTTPS site.");
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushState(permission === "denied" ? "denied" : "disabled");
        setMessage("Notification permission was not granted.");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64UrlToBytes(vapidPublicKey),
      });
      const response = await fetch("/api/push-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Could not save this device.");
      }
      setPushState("enabled");
      setMessage("Push notifications enabled for this device.");
    } catch (error) {
      setMessage(error.message || "Could not enable push notifications.");
    }
  }

  async function disablePush() {
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push-subscription", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setPushState("disabled");
      setMessage("Push notifications disabled for this device.");
    } catch {
      setMessage("Could not disable push notifications.");
    }
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    setNotifications((items) => items.map((item) => ({ ...item, is_read: 1 })));
    setUnreadCount(0);
  }

  async function openNotification(item) {
    if (item.type === "new_profile") {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      if (response.ok) {
        setNotifications((items) => items.filter((entry) => entry.id !== item.id));
        if (!item.is_read) setUnreadCount((count) => Math.max(0, count - 1));
      } else {
        setMessage("Could not update this notification.");
      }
    } else if (!item.is_read) {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      setNotifications((items) => items.map((entry) => entry.id === item.id ? { ...entry, is_read: 1 } : entry));
      setUnreadCount((count) => Math.max(0, count - 1));
    }
    setOpen(false);
    const href = typeof item.href === "string" && item.href.startsWith("/") ? item.href : "/";
    router.push(href);
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-xl hover:bg-pink-50"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink-600 px-1 text-xs font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section className="fixed left-1/2 top-16 z-[70] flex max-h-[calc(100dvh-5rem)] w-[calc(100vw-1rem)] max-w-[24rem] -translate-x-1/2 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-14 sm:max-h-[80vh] sm:w-96 sm:translate-x-0">
          <div className="flex items-center justify-between border-b p-4">
            <div>
              <h2 className="font-bold text-gray-900">Notifications</h2>
              <p className="text-xs text-gray-500">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 && (
              <button type="button" onClick={markAllRead} className="text-sm font-medium text-pink-600">
                Mark all read
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <p className="p-5 text-sm text-gray-500">Loading…</p>
            ) : notifications.length ? notifications.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => openNotification(item)}
                className={`block w-full border-b p-4 text-left hover:bg-pink-50 ${item.is_read ? "bg-white" : "bg-pink-50/70"}`}
              >
                <span className="flex items-start gap-3">
                  <span className="mt-1 text-lg">{item.type === "new_profile" ? "👤" : "🔐"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-gray-900">{item.title}</span>
                    <span className="mt-1 block text-sm text-gray-600">{item.body}</span>
                    <time className="mt-2 block text-xs text-gray-400">{new Date(item.created_at).toLocaleString()}</time>
                  </span>
                  {!item.is_read && <span className="mt-2 h-2 w-2 rounded-full bg-pink-600" />}
                </span>
              </button>
            )) : (
              <p className="p-5 text-sm text-gray-500">{message || "You are all caught up."}</p>
            )}
          </div>

          <div className="border-t bg-gray-50 p-4">
            {isDemo ? (
              <p className="text-xs text-gray-600">Push notifications are turned off in the review demo.</p>
            ) : pushState === "enabled" ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-green-700">This device receives push notifications.</p>
                <button type="button" onClick={disablePush} className="text-xs font-medium text-gray-600 underline">Turn off</button>
              </div>
            ) : pushState === "unsupported" ? (
              <p className="text-xs text-gray-600">This browser does not support web push.</p>
            ) : pushState === "denied" ? (
              <p className="text-xs text-gray-600">Allow notifications in this browser’s site settings to enable push.</p>
            ) : (
              <button
                type="button"
                onClick={enablePush}
                className="w-full rounded-lg bg-pink-600 px-3 py-2 text-sm font-semibold text-white hover:bg-pink-700"
              >
                Enable notifications on this device
              </button>
            )}
            {message && notifications.length > 0 && <p className="mt-2 text-xs text-gray-600">{message}</p>}
          </div>
        </section>
      )}
    </div>
  );
}

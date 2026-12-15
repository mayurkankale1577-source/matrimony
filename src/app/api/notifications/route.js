import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import {
  backfillRecentProfilesForUser,
  getPublicVapidKey,
} from "@/lib/notifications";

async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  return token ? verifyToken(token) : null;
}

export async function GET(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (user.isDemo) {
    return NextResponse.json({ notifications: [], unreadCount: 0, vapidPublicKey: "" });
  }

  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("backfill") === "recent") {
      await backfillRecentProfilesForUser(user.id);
    }

    const [notifications] = await db.query(
      `SELECT id, type, title, body, href, is_read, created_at
       FROM notifications AS notification
       WHERE user_id = ?
         AND (
           type <> 'new_profile'
           OR EXISTS (
             SELECT 1 FROM users AS target_user
             INNER JOIN profiles AS target_profile ON target_profile.user_id = target_user.id
             WHERE target_profile.visibility = 'public'
               AND notification.is_read = 0
               AND notification.href = CONCAT('/profile/', target_user.id)
           )
         )
       ORDER BY created_at DESC LIMIT 30`,
      [user.id]
    );
    const [counts] = await db.query(
      `SELECT COUNT(*) AS unreadCount
       FROM notifications AS notification
       WHERE user_id = ? AND is_read = 0
         AND (
           type <> 'new_profile'
           OR EXISTS (
             SELECT 1 FROM users AS target_user
             INNER JOIN profiles AS target_profile ON target_profile.user_id = target_user.id
             WHERE target_profile.visibility = 'public'
               AND notification.href = CONCAT('/profile/', target_user.id)
           )
         )`,
      [user.id]
    );

    return NextResponse.json({
      notifications,
      unreadCount: Number(counts[0]?.unreadCount || 0),
      vapidPublicKey: getPublicVapidKey(),
    });
  } catch (error) {
    console.error("Notification fetch failed:", error.code || error.message);
    return NextResponse.json(
      { message: "Notifications are not set up yet." },
      { status: 503 }
    );
  }
}

export async function PATCH(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (user.isDemo) return NextResponse.json({ success: true });

  try {
    const body = await request.json();
    if (body.markAllRead === true) {
      await db.query("UPDATE notifications SET is_read = 1 WHERE user_id = ?", [user.id]);
    } else if (Number.isInteger(Number(body.id))) {
      await db.query(
        "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
        [Number(body.id), user.id]
      );
    } else {
      return NextResponse.json({ message: "A notification id is required." }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Notification update failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not update notification." }, { status: 500 });
  }
}

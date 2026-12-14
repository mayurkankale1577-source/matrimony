import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { hashPushEndpoint } from "@/lib/notifications";

async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  return token ? verifyToken(token) : null;
}

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  if (user.isDemo) return NextResponse.json({ message: "Push is unavailable in demo." }, { status: 403 });

  try {
    const subscription = await request.json();
    const endpoint = subscription?.endpoint;
    const p256dh = subscription?.keys?.p256dh;
    const auth = subscription?.keys?.auth;

    if (
      typeof endpoint !== "string" ||
      !endpoint.startsWith("https://") ||
      typeof p256dh !== "string" ||
      typeof auth !== "string"
    ) {
      return NextResponse.json({ message: "Invalid push subscription." }, { status: 400 });
    }

    await db.query(
      `INSERT INTO push_subscriptions (user_id, endpoint_hash, endpoint, p256dh, auth)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), endpoint = VALUES(endpoint),
         p256dh = VALUES(p256dh), auth = VALUES(auth)`,
      [user.id, hashPushEndpoint(endpoint), endpoint, p256dh, auth]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Push subscription save failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not enable push notifications." }, { status: 503 });
  }
}

export async function DELETE(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const { endpoint } = await request.json();
    if (typeof endpoint !== "string") {
      return NextResponse.json({ message: "Invalid push endpoint." }, { status: 400 });
    }

    await db.query(
      "DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint_hash = ?",
      [user.id, hashPushEndpoint(endpoint)]
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Push subscription removal failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not disable push notifications." }, { status: 503 });
  }
}

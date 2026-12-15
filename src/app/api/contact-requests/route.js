import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { getContactState } from "@/lib/contact-access";
import { notifyUsers } from "@/lib/notifications";
import db from "@/lib/db";

async function currentMember() {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;
  try {
    const user = verifyToken(token);
    return user?.isDemo ? null : user;
  } catch {
    return null;
  }
}

export async function GET(request) {
  const user = await currentMember();
  if (!user) return NextResponse.json({ message: "Sign in with a member account to continue." }, { status: 401 });

  try {
    const profileId = Number(new URL(request.url).searchParams.get("profileId"));
    if (Number.isSafeInteger(profileId) && profileId > 0) {
      const [profiles] = await db.query("SELECT visibility FROM profiles WHERE user_id = ? LIMIT 1", [profileId]);
      if (!profiles.length) return NextResponse.json({ message: "Profile not found." }, { status: 404 });
      const state = profileId === Number(user.id)
        ? { blocked: false, blockedByYou: false, blockedYou: false, requestStatus: null }
        : await getContactState(user.id, profileId);
      return NextResponse.json({ visibility: profiles[0].visibility || "public", ...state });
    }

    const [requests] = await db.query(
      `SELECT requests.id, requests.sender_id, requests.receiver_id, requests.status,
              requests.created_at, sender.full_name AS sender_name,
              receiver.full_name AS receiver_name
       FROM contact_requests AS requests
       INNER JOIN users AS sender ON sender.id = requests.sender_id
       INNER JOIN users AS receiver ON receiver.id = requests.receiver_id
       WHERE ((requests.receiver_id = ? AND requests.status = 'pending') OR requests.sender_id = ?)
         AND NOT EXISTS (
           SELECT 1 FROM user_blocks AS blocks
           WHERE (blocks.blocker_id = requests.sender_id AND blocks.blocked_id = requests.receiver_id)
              OR (blocks.blocker_id = requests.receiver_id AND blocks.blocked_id = requests.sender_id)
         )
       ORDER BY requests.created_at DESC LIMIT 100`,
      [user.id, user.id]
    );
    return NextResponse.json({ requests });
  } catch (error) {
    console.error("Contact request fetch failed:", error.code || error.message);
    return NextResponse.json({ message: "Contact requests are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request) {
  const user = await currentMember();
  if (!user) return NextResponse.json({ message: "Sign in with a member account to continue." }, { status: 401 });

  try {
    const { receiverId: rawReceiverId } = await request.json();
    const receiverId = Number(rawReceiverId);
    if (!Number.isSafeInteger(receiverId) || receiverId < 1 || receiverId === Number(user.id)) {
      return NextResponse.json({ message: "Choose a valid profile." }, { status: 400 });
    }

    const [profiles] = await db.query("SELECT visibility FROM profiles WHERE user_id = ? LIMIT 1", [receiverId]);
    if (!profiles.length) return NextResponse.json({ message: "Profile not found." }, { status: 404 });
    if (profiles[0].visibility !== "private") {
      return NextResponse.json({ message: "This profile is public. You can contact them directly." }, { status: 409 });
    }

    const state = await getContactState(user.id, receiverId);
    if (state.blocked) return NextResponse.json({ message: "This profile is not accepting contact from this account." }, { status: 403 });

    const [inserted] = await db.query(
      `INSERT INTO contact_requests (sender_id, receiver_id, status)
       VALUES (?, ?, 'pending')
       ON DUPLICATE KEY UPDATE
         created_at = IF(status = 'declined', CURRENT_TIMESTAMP, created_at),
         status = IF(status = 'declined', 'pending', status)`,
      [user.id, receiverId]
    );
    const [saved] = await db.query(
      "SELECT id, status, created_at FROM contact_requests WHERE sender_id = ? AND receiver_id = ? LIMIT 1",
      [user.id, receiverId]
    );
    if (inserted.affectedRows > 0 && saved[0]?.status === "pending") {
      const [senders] = await db.query("SELECT full_name FROM users WHERE id = ? LIMIT 1", [user.id]);
      await notifyUsers([receiverId], {
        eventKey: `contact-request-${user.id}-${receiverId}-${new Date(saved[0].created_at).getTime()}`,
        type: "contact_request",
        title: "नवीन संपर्क विनंती",
        body: `${senders[0]?.full_name || "एका सदस्याने"} तुमच्या खाजगी प्रोफाइलसाठी विनंती पाठवली आहे.`,
        href: "/dashboard/contact-requests",
      }).catch((error) => console.error("Contact request notification failed:", error.code || error.message));
    }
    return NextResponse.json({ success: true, status: saved[0]?.status || "pending" });
  } catch (error) {
    console.error("Contact request send failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not send the contact request. Please try again." }, { status: 503 });
  }
}

export async function PATCH(request) {
  const user = await currentMember();
  if (!user) return NextResponse.json({ message: "Sign in with a member account to continue." }, { status: 401 });

  try {
    const { id: rawId, status } = await request.json();
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1 || !["accepted", "declined"].includes(status)) {
      return NextResponse.json({ message: "Choose accept or decline for a valid request." }, { status: 400 });
    }
    const [pending] = await db.query(
      "SELECT sender_id FROM contact_requests WHERE id = ? AND receiver_id = ? AND status = 'pending' LIMIT 1",
      [id, user.id]
    );
    if (!pending.length) return NextResponse.json({ message: "This request is no longer pending." }, { status: 404 });
    const state = await getContactState(pending[0].sender_id, user.id);
    if (state.blocked) return NextResponse.json({ message: "This member is blocked." }, { status: 403 });
    const [result] = await db.query(
      "UPDATE contact_requests SET status = ? WHERE id = ? AND receiver_id = ? AND status = 'pending'",
      [status, id, user.id]
    );
    if (!result.affectedRows) return NextResponse.json({ message: "This request is no longer pending." }, { status: 404 });
    if (status === "accepted") {
      await notifyUsers([pending[0].sender_id], {
        eventKey: `contact-accepted-${id}`,
        type: "contact_accepted",
        title: "संपर्क विनंती स्वीकारली",
        body: "तुमची संपर्क विनंती स्वीकारली आहे. आता संदेश किंवा कॉल करू शकता.",
        href: `/dashboard/messages/${user.id}`,
      }).catch((error) => console.error("Contact approval notification failed:", error.code || error.message));
    }
    return NextResponse.json({ success: true, status });
  } catch (error) {
    console.error("Contact request update failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not update the contact request." }, { status: 503 });
  }
}

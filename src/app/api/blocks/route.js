import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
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

export async function GET() {
  const user = await currentMember();
  if (!user) return NextResponse.json({ message: "Sign in with a member account to continue." }, { status: 401 });
  try {
    const [members] = await db.query(
      `SELECT users.id, users.full_name, user_blocks.created_at
       FROM user_blocks INNER JOIN users ON users.id = user_blocks.blocked_id
       WHERE user_blocks.blocker_id = ? ORDER BY user_blocks.created_at DESC`,
      [user.id]
    );
    return NextResponse.json({ members });
  } catch (error) {
    console.error("Blocked members fetch failed:", error.code || error.message);
    return NextResponse.json({ message: "Blocked members are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request) {
  const user = await currentMember();
  if (!user) return NextResponse.json({ message: "Sign in with a member account to continue." }, { status: 401 });

  try {
    const { userId: rawUserId } = await request.json();
    const userId = Number(rawUserId);
    if (!Number.isSafeInteger(userId) || userId < 1 || userId === Number(user.id)) {
      return NextResponse.json({ message: "Choose a valid member to block." }, { status: 400 });
    }
    const [target] = await db.query("SELECT id FROM users WHERE id = ? LIMIT 1", [userId]);
    if (!target.length) return NextResponse.json({ message: "Member not found." }, { status: 404 });

    await db.query("INSERT IGNORE INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)", [user.id, userId]);
    await db.query(
      "DELETE FROM contact_requests WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)",
      [user.id, userId, userId, user.id]
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Block member failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not block this member." }, { status: 503 });
  }
}

export async function DELETE(request) {
  const user = await currentMember();
  if (!user) return NextResponse.json({ message: "Sign in with a member account to continue." }, { status: 401 });

  try {
    const { userId: rawUserId } = await request.json();
    const userId = Number(rawUserId);
    if (!Number.isSafeInteger(userId) || userId < 1 || userId === Number(user.id)) {
      return NextResponse.json({ message: "Choose a valid member to unblock." }, { status: 400 });
    }
    await db.query("DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", [user.id, userId]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unblock member failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not unblock this member." }, { status: 503 });
  }
}
